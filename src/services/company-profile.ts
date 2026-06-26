import { getTickerMapping } from "./sec-mapping.service";
import { getCompanySubmissions } from "./sec-edgar.service";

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

function formatMarketCap(value: number | null | undefined): string {
  if (value == null) return "Not available";
  if (value >= 1e12) return `$${(value / 1e12).toFixed(2)}T`;
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`;
  if (value >= 1e6) return `$${(value / 1e6).toFixed(0)}M`;
  return `$${value.toLocaleString()}`;
}

export async function getCompanyProfile(ticker: string): Promise<CompanyProfile> {
  const mapping = await getTickerMapping(ticker).catch(() => null);
  const subs = mapping ? await getCompanySubmissions(ticker).catch(() => null) : null;

  const t = ticker.toUpperCase();
  const name = mapping?.name ?? t;
  const cik = mapping?.cik ?? "";
  const exchange = subs?.exchanges?.[0] ?? "Not available";

  return {
    logo: `https://logo.clearbit.com/${t.toLowerCase()}.com`,
    companyName: name,
    ticker: t,
    cik,
    exchange,
    sector: "Refer to latest 10-K filing",
    industry: "Refer to latest 10-K filing",
    marketCap: "Not available",
    headquarters: "Refer to latest 10-K filing",
    fiscalYearEnd: "Not available",
    ceo: "Refer to latest 10-K filing",
    description: "Refer to Item 1 (Business Overview) in latest 10-K filing",
  };
}
