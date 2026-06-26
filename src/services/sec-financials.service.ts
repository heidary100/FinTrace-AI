import { getTickerMapping, padCIK } from "./sec-mapping.service";
import { cached } from "@/lib/cache";

const USER_AGENT = "FinanceAgent (your-email@example.com)";
const COMPANY_FACTS_BASE = "https://data.sec.gov/api/xbrl/companyfacts";

const DEBUG = process.env.DEBUG_SEC === "true";
const debugLog = (...args: any[]) => { if (DEBUG) console.log("[sec-financials]", ...args); };

const CONCEPT_MAP: Record<string, string[]> = {
  revenue: [
    "Revenues",
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "SalesRevenueNet",
    "RevenueFromContractWithCustomer",
    "TotalRevenues",
    "OperatingRevenue",
    "Revenue",
    "TotalOperatingIncome",
    "InterestIncome",
    "NoninterestIncome",
    "TotalRevenueAndOtherIncome",
  ],
  grossProfit: ["GrossProfit"],
  operatingIncome: ["OperatingIncomeLoss"],
  netIncome: [
    "NetIncomeLoss",
    "ProfitLoss",
    "NetIncomeAvailableToCommonStockholders",
    "NetIncomeFromContinuingOperations",
    "NetIncomeAttributableToParent",
    "ProfitLossFromContinuingOperations",
  ],
  assets: ["Assets", "TotalAssets"],
  liabilities: ["Liabilities", "TotalLiabilities"],
  equity: [
    "StockholdersEquity",
    "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
    "EquityAttributableToParent",
    "TotalEquity",
    "ShareholdersEquityIncludingPortionAttributableToNoncontrollingInterest",
  ],
  operatingCashFlow: [
    "NetCashProvidedByOperatingActivities",
    "NetCashProvidedByUsedInOperatingActivities",
    "NetCashFromOperatingActivities",
    "CashFlowsFromOperatingUsedInOperatingActivities",
    "NetCashProvidedByOperatingActivitiesContinuingOperations",
  ],
  investingCashFlow: [
    "NetCashUsedInInvestingActivities",
    "NetCashFromInvestingActivities",
    "NetCashProvidedByUsedInInvestingActivities",
  ],
  financingCashFlow: [
    "NetCashProvidedByFinancingActivities",
    "NetCashFromFinancingActivities",
    "NetCashProvidedByUsedInFinancingActivities",
  ],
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
    const usdKey = Object.keys(concept.units ?? {}).find(
      (k) => k.toUpperCase() === "USD"
    );
    const raw = usdKey ? concept.units[usdKey] : [];
    if (raw.length > 0) return raw;
  }
  return [];
}

function filterAnnual(facts: RawFact[]): RawFact[] {
  const annual = facts.filter(
    (f) => (f.fp === "FY" || f.fp === "YTD") && f.fy != null && f.val != null,
  );
  if (annual.length > 0) {
    const seen = new Set<number>();
    return annual
      .sort((a, b) => (b.fy ?? 0) - (a.fy ?? 0))
      .filter((f) => {
        if (seen.has(f.fy!)) return false;
        seen.add(f.fy!);
        return true;
      })
      .sort((a, b) => (a.fy ?? 0) - (b.fy ?? 0));
  }

  // Fallback: use latest quarterly values as approximate annual
  const byYear = new Map<number, RawFact[]>();
  for (const f of facts) {
    if (f.fy == null || f.val == null) continue;
    if (!byYear.has(f.fy)) byYear.set(f.fy, []);
    byYear.get(f.fy)!.push(f);
  }
  const result: RawFact[] = [];
  for (const [year, entries] of byYear) {
    // pick the most recent filing in each year
    entries.sort((a, b) => new Date(b.end).getTime() - new Date(a.end).getTime());
    result.push(entries[0]);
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
    // On HTTP error, return empty facts to allow graceful degradation
    if (!res.ok) {
      return { facts: { usGaap: {} } };
    }
    return res.json() as Promise<{ facts?: { usGaap?: Record<string, RawConcept> } }>;
  });

  const rawFacts = (data as any)?.facts;
  if (!rawFacts) {
    // No facts at all, return empty
    return {
      revenue: [],
      netIncome: [],
      assets: [],
      liabilities: [],
      cashFlow: [],
      metadata: { fiscalPeriods: [] },
    };
  }

  const usGaap: Record<string, RawConcept> = rawFacts["us-gaap"] ?? {};
  const allKeys = Object.keys(usGaap);

  debugLog("raw SEC response size (bytes):", JSON.stringify(data).length);
  debugLog("total us-gaap concepts available:", allKeys.length);

  // Categorized key search
  const revenueLike = allKeys.filter((k) => /revenue|sales|income/i.test(k));
  const incomeLike = allKeys.filter((k) => /net.?income|profit.?loss|earning/i.test(k));
  const assetLike = allKeys.filter((k) => /asset|liabilit|equity|balance/i.test(k));

  debugLog("available revenue-like fields:", revenueLike);
  debugLog("available income-like fields:", incomeLike);
  debugLog("available asset-like fields:", assetLike);
  debugLog("us-gaap keys (first 30):", allKeys.slice(0, 30));

  const raw: Record<string, RawFact[]> = {};
  for (const [key, candidates] of Object.entries(CONCEPT_MAP)) {
    const picked = pickFacts(usGaap, candidates);
    debugLog(`${key}: search tags [${candidates.join(", ")}] → ${picked.length} raw facts`);
    if (picked.length === 0) {
      debugLog(`${key}: no raw facts found for any of the candidate tags`);
      raw[key] = [];
      continue;
    }
    const filtered = filterAnnual(picked);
    raw[key] = filtered;
    const sample = filtered.slice(-3).map((f) => ({ fy: f.fy, val: f.val }));
    debugLog(`${key}: ${filtered.length} annual facts, sample:`, sample);
  }

  // Compute equity from assets - liabilities if not found
  if (
    (raw.equity.length === 0 || raw.equity.every((f) => f.val === 0)) &&
    raw.assets.length > 0 &&
    raw.liabilities.length > 0
  ) {
    const years = new Set(
      [...raw.assets.map((f) => f.fy), ...raw.liabilities.map((f) => f.fy)].filter(
        (fy): fy is number => fy !== undefined,
      ),
    );
    for (const y of years) {
      const a = raw.assets.find((f) => f.fy === y);
      const l = raw.liabilities.find((f) => f.fy === y);
      if (a && l) {
        // Avoid duplicating
        const exists = raw.equity.some((f) => f.fy === y);
        if (!exists) {
          raw.equity.push({ end: a.end, val: a.val - l.val, fy: y, fp: "FY" });
        }
      }
    }
    // Sort by fy
    if (raw.equity.length > 0) {
      raw.equity.sort((a, b) => (a.fy ?? 0) - (b.fy ?? 0));
    }
  }

  // Determine periods from the metric with the most data
  const allPeriodSets = Object.values(raw)
    .filter((a) => a.length > 0)
    .map((a) => a.map((f) => `FY${f.fy}`));
  const periods =
    allPeriodSets.sort((a, b) => b.length - a.length)[0] ?? [];

  const MAX_PERIODS = 10;
  const extract = (arr: RawFact[], periodsCount: number): number[] => {
    if (arr.length === 0) return [];
    const sorted = [...arr].sort((a, b) => (a.fy ?? 0) - (b.fy ?? 0));
    return sorted.slice(-Math.min(periodsCount, MAX_PERIODS)).map((f) => f.val);
  };

  const count = Math.min(periods.length, MAX_PERIODS);

  return {
    revenue: extract(raw.revenue, count),
    netIncome: extract(raw.netIncome, count),
    assets: extract(raw.assets, count),
    liabilities: extract(raw.liabilities, count),
    cashFlow: extract(raw.operatingCashFlow, count),
    metadata: { fiscalPeriods: periods },
  };
}