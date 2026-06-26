import secApi from "sec-api";
import { searchLatest10K } from "./sec-api";

export interface CompanyProfile {
  logo: string;
  companyName: string;
  ticker: string;
  cik: string;
  exchange: string;
  sector: string;
  industry: string;
  marketCap: string;
  headquarters: string;
  fiscalYearEnd: string;
  ceo: string;
  description: string;
}

function init(): void {
  const apiKey = process.env.SEC_API_KEY;
  if (!apiKey) throw new Error("SEC_API_KEY environment variable is required");
  secApi.setApiKey(apiKey);
}

async function getMapping(ticker: string): Promise<Record<string, unknown> | null> {
  try {
    const result = await secApi.mappingApi.resolve("ticker", ticker);
    if (Array.isArray(result) && result.length > 0) {
      return result[0] as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

async function getFloat(ticker: string): Promise<Record<string, unknown> | null> {
  try {
    const result = await secApi.floatApi.getFloat({ ticker });
    return result as Record<string, unknown> | null;
  } catch {
    return null;
  }
}

function formatMarketCap(value: number | null | undefined): string {
  if (value == null) return "Not available";
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(0)}M`;
  return `$${value.toLocaleString()}`;
}

export async function getCompanyProfile(ticker: string): Promise<CompanyProfile> {
  init();

  const [mapping, float, filing] = await Promise.all([
    getMapping(ticker).catch(() => null),
    getFloat(ticker).catch(() => null),
    searchLatest10K(ticker).catch(() => null),
  ]);

  const t = ticker.toUpperCase();
  const name =
    (mapping?.name as string) ??
    (filing && "code" in filing ? t : (filing as { companyName?: string })?.companyName) ??
    t;
  const cik =
    (mapping?.cik as string) ??
    (filing && !("code" in filing) ? (filing as { cik?: string })?.cik : null) ??
    "";

  return {
    logo: `https://logo.clearbit.com/${t.toLowerCase()}.com`,
    companyName: String(name),
    ticker: t,
    cik: String(cik),
    exchange: (mapping?.exchange as string) ?? "Not available",
    sector: (mapping?.sicDescription as string) ?? "Not available",
    industry: (mapping?.industry as string) ?? (mapping?.sicDescription as string) ?? "Not available",
    marketCap: formatMarketCap(float?.outstandingShares ? (float.outstandingShares as number) * (float?.price as number ?? 1) : undefined),
    headquarters:
      [mapping?.businessCity as string, mapping?.businessState as string]
        .filter(Boolean)
        .join(", ") || "Not available",
    fiscalYearEnd: (mapping?.fiscalYearEnd as string) ?? "Not available",
    ceo: "Refer to latest 10-K filing",
    description: "Refer to Item 1 (Business Overview) in latest 10-K filing",
  };
}
