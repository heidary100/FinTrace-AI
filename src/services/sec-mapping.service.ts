import { cached, DEFAULT_TTL } from "@/lib/cache";

const USER_AGENT = "FinanceAgent (your-email@example.com)";
const CIK_MAPPING_URL = "https://www.sec.gov/files/company_tickers.json";

export interface TickerMapping {
  cik: string;
  name: string;
  ticker: string;
}

async function loadMapping(): Promise<Record<string, TickerMapping>> {
  const res = await fetch(CIK_MAPPING_URL, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`SEC ticker mapping fetch failed (${res.status})`);
  const raw: Record<string, { cik_str: number; ticker: string; title: string }> = await res.json();
  const map: Record<string, TickerMapping> = {};
  for (const key of Object.keys(raw)) {
    const e = raw[key];
    map[e.ticker] = { cik: String(e.cik_str), name: e.title, ticker: e.ticker };
  }
  return map;
}

export function padCIK(cik: string): string {
  return cik.padStart(10, "0");
}

export async function getCIK(ticker: string): Promise<string> {
  const map = await cached("ticker-mapping", loadMapping, DEFAULT_TTL);
  const upper = ticker.toUpperCase();
  const entry = map[upper];
  if (!entry) throw new Error(`Ticker "${ticker}" not found in SEC CIK mapping`);
  return padCIK(entry.cik);
}

export async function getTickerMapping(ticker: string): Promise<TickerMapping> {
  const map = await cached("ticker-mapping", loadMapping, DEFAULT_TTL);
  const upper = ticker.toUpperCase();
  const entry = map[upper];
  if (!entry) throw new Error(`Ticker "${ticker}" not found in SEC CIK mapping`);
  return entry;
}
