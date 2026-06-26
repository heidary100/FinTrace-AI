import { getTickerMapping, padCIK } from "./sec-mapping.service";
import { cached } from "@/lib/cache";

const USER_AGENT = "FinanceAgent (your-email@example.com)";
const COMPANY_FACTS_BASE = "https://data.sec.gov/api/xbrl/companyfacts";

const CONCEPT_MAP: Record<string, string[]> = {
  revenue: [
    "Revenues",
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "SalesRevenueNet",
    "RevenueFromContractWithCustomer",
  ],
  grossProfit: ["GrossProfit"],
  operatingIncome: ["OperatingIncomeLoss"],
  netIncome: ["NetIncomeLoss"],
  assets: ["Assets"],
  liabilities: ["Liabilities"],
  equity: ["StockholdersEquity", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
  operatingCashFlow: ["NetCashProvidedByOperatingActivities"],
  investingCashFlow: ["NetCashUsedInInvestingActivities"],
  financingCashFlow: ["NetCashProvidedByFinancingActivities"],
};

interface RawFact {
  end: string;
  val: number;
  fy?: number;
  fp?: string;
}

interface RawConcept {
  label: string;
  units: Record<string, RawFact[]>;
}

function pickFacts(concepts: Record<string, RawConcept>, candidates: string[]): RawFact[] {
  for (const tag of candidates) {
    const concept = concepts[tag];
    if (!concept) continue;
    const raw = concept.units?.USD ?? concept.units?.usd ?? [];
    if (raw.length > 0) return raw;
  }
  return [];
}

function filterAnnual(facts: RawFact[]): RawFact[] {
  const seen = new Set<number>();
  const result: RawFact[] = [];
  const sorted = [...facts]
    .filter((f) => f.fp === "FY" && f.fy != null && f.val != null)
    .sort((a, b) => (b.fy ?? 0) - (a.fy ?? 0));

  for (const f of sorted) {
    if (!seen.has(f.fy!)) {
      seen.add(f.fy!);
      result.push(f);
    }
  }

  return result.sort((a, b) => (a.fy ?? 0) - (b.fy ?? 0));
}

export interface NormalizedFinancials {
  revenue: number[];
  netIncome: number[];
  assets: number[];
  liabilities: number[];
  cashFlow: number[];
  metadata: {
    fiscalPeriods: string[];
  };
}

export async function extractFinancials(tickerOrCik: string): Promise<NormalizedFinancials> {
  const isCik = /^\d{1,10}$/.test(tickerOrCik.replace(/-/g, ""));
  let padded: string;

  if (isCik) {
    padded = padCIK(tickerOrCik.replace(/-/g, ""));
  } else {
    const { cik } = await getTickerMapping(tickerOrCik);
    padded = padCIK(cik);
  }

  const url = `${COMPANY_FACTS_BASE}/CIK${padded}.json`;
  const data = await cached(`company-facts:${padded}`, async () => {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`Company facts fetch failed (${res.status})`);
    return res.json() as Promise<{ facts?: { usGaap?: Record<string, RawConcept> } }>;
  });
  const usGaap = data.facts?.usGaap ?? {};

  const raw: Record<string, RawFact[]> = {};
  for (const [key, candidates] of Object.entries(CONCEPT_MAP)) {
    raw[key] = filterAnnual(pickFacts(usGaap, candidates));
  }

  const periods = raw.revenue.length > 0
    ? raw.revenue.map((f) => `FY${f.fy}`)
    : (Object.values(raw).find((a) => a.length > 0)?.map((f) => `FY${f.fy}`) ?? []);

  const extract = (arr: RawFact[], periodsCount: number): number[] => {
    if (arr.length === 0) return [];
    const sorted = [...arr].sort((a, b) => (a.fy ?? 0) - (b.fy ?? 0));
    return sorted.slice(-periodsCount).map((f) => f.val);
  };

  const count = periods.length;

  return {
    revenue: extract(raw.revenue, count),
    netIncome: extract(raw.netIncome, count),
    assets: extract(raw.assets, count),
    liabilities: extract(raw.liabilities, count),
    cashFlow: extract(raw.operatingCashFlow, count),
    metadata: { fiscalPeriods: periods },
  };
}
