import type { SecError, Latest10KResult, ExtractedSection } from "@/types/sec";

const USER_AGENT = "FinanceAgent (your-email@example.com)";
const CIK_MAPPING_URL = "https://www.sec.gov/files/company_tickers.json";
const SUBMISSIONS_BASE = "https://data.sec.gov/submissions";
const COMPANY_FACTS_BASE = "https://data.sec.gov/api/xbrl/companyfacts";
const EDGAR_ARCHIVES = "https://www.sec.gov/Archives/edgar/data";
const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

export interface TickerMapping {
  cik: string;
  name: string;
  ticker: string;
}

export interface RecentFiling {
  accessionNumber: string;
  filingDate: string;
  reportDate: string;
  form: string;
  primaryDocument: string;
  primaryDocDescription: string;
  isXBRL: boolean;
}

export interface CompanySubmissions {
  cik: string;
  name: string;
  tickers: string[];
  exchanges: string[];
  filings: RecentFiling[];
}

export interface FactValue {
  end: string;
  val: number;
  fy?: number;
  fp?: string;
  frame?: string;
}

export interface CompanyFactsResult {
  cik: string;
  entityName: string;
  facts: Record<string, { label: string; description: string; values: FactValue[] }>;
}

function toSecError(error: unknown): SecError {
  if (error instanceof Error) return { code: "SEC_API_ERROR", message: error.message, status: 500 };
  return { code: "SEC_UNKNOWN_ERROR", message: "An unknown error occurred", status: 500 };
}

let tickerCache: Record<string, TickerMapping> | null = null;

export async function getCIKFromTicker(ticker: string): Promise<TickerMapping> {
  if (!tickerCache) {
    const res = await fetch(CIK_MAPPING_URL, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`Failed to fetch CIK mapping: ${res.status}`);
    const raw: Record<string, { cik_str: number; ticker: string; title: string }> = await res.json();
    tickerCache = {};
    for (const key of Object.keys(raw)) {
      const e = raw[key];
      tickerCache[e.ticker] = { cik: String(e.cik_str), name: e.title, ticker: e.ticker };
    }
  }
  const upper = ticker.toUpperCase();
  const entry = tickerCache[upper];
  if (!entry) throw new Error(`Ticker "${ticker}" not found in SEC CIK mapping`);
  return entry;
}

function padCIK(cik: string): string {
  return cik.padStart(10, "0");
}

async function secFetch(url: string, retries = MAX_RETRIES): Promise<Response> {
  for (let i = 0; i < retries; i++) {
    const res = await fetch(url, {
      headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
    });
    if (res.ok) return res;
    if (res.status === 404) throw new Error(`Resource not found: ${url}`);
    if (res.status === 429 && i < retries - 1) {
      await new Promise((r) => setTimeout(r, RETRY_DELAY_MS * (i + 1)));
      continue;
    }
    throw new Error(`SEC request failed (${res.status}): ${url}`);
  }
  throw new Error(`SEC request failed after ${retries} retries: ${url}`);
}

export async function getCompanySubmissions(ticker: string): Promise<CompanySubmissions> {
  const { cik, name } = await getCIKFromTicker(ticker);
  const padded = padCIK(cik);
  const res = await secFetch(`${SUBMISSIONS_BASE}/CIK${padded}.json`);
  const data: Record<string, unknown> = await res.json();
  const recent = (data as Record<string, any>).filings?.recent;
  if (!recent) throw new Error(`No filing data for CIK ${padded}`);

  const filings: RecentFiling[] = [];
  for (let i = 0; i < recent.accessionNumber.length; i++) {
    filings.push({
      accessionNumber: recent.accessionNumber[i],
      filingDate: recent.filingDate[i],
      reportDate: recent.reportDate[i],
      form: recent.form[i],
      primaryDocument: recent.primaryDocument[i],
      primaryDocDescription: recent.primaryDocDescription?.[i] ?? "",
      isXBRL: recent.isXBRL?.[i] === 1,
    });
  }

  return { cik, name: ((data as any).name ?? name) as string, tickers: (data as any).tickers ?? [], exchanges: (data as any).exchanges ?? [], filings };
}

export async function getCompanyFacts(ticker: string): Promise<CompanyFactsResult> {
  const { cik } = await getCIKFromTicker(ticker);
  const padded = padCIK(cik);
  const res = await secFetch(`${COMPANY_FACTS_BASE}/CIK${padded}.json`);
  const data: Record<string, unknown> = await res.json();

  const usGaap = ((data as any).facts?.usGaap ?? {}) as Record<string, any>;
  const facts: CompanyFactsResult["facts"] = {};
  for (const [key, entry] of Object.entries(usGaap)) {
    const unitKeys = Object.keys(entry.units ?? {});
    const unitKey = unitKeys[0] ?? "USD";
    const values: FactValue[] = (entry.units?.[unitKey] ?? []).map((v: any) => ({
      end: v.end,
      val: v.val,
      fy: v.fy,
      fp: v.fp,
      frame: v.frame,
    }));
    facts[key] = { label: entry.label ?? key, description: entry.description ?? "", values };
  }

  return { cik, entityName: (data as any).entityName as string, facts };
}

function buildFilingUrl(cik: string, accessionNumber: string, doc: string): string {
  return `${EDGAR_ARCHIVES}/${padCIK(cik)}/${accessionNumber.replace(/-/g, "")}/${doc}`;
}

function buildIndexUrl(cik: string, accessionNumber: string): string {
  return `${EDGAR_ARCHIVES}/${padCIK(cik)}/${accessionNumber.replace(/-/g, "")}/${accessionNumber.replace(/-/g, "")}-index.html`;
}

function buildFilingResult(ticker: string, formType: string, cik: string, name: string, filing: RecentFiling): Latest10KResult {
  return {
    ticker: ticker.toUpperCase(),
    companyName: name,
    cik,
    filing: {
      accessionNo: filing.accessionNumber,
      cik,
      ticker: ticker.toUpperCase(),
      companyName: name,
      companyNameLong: name,
      formType,
      description: filing.primaryDocDescription,
      filedAt: filing.filingDate,
      periodOfReport: filing.reportDate,
      linkToHtml: buildFilingUrl(cik, filing.accessionNumber, filing.primaryDocument),
      linkToTxt: buildFilingUrl(cik, filing.accessionNumber, filing.primaryDocument),
      linkToFilingDetails: buildIndexUrl(cik, filing.accessionNumber),
    },
  };
}

export async function searchLatest10K(ticker: string): Promise<Latest10KResult | SecError> {
  try {
    const { cik, name } = await getCIKFromTicker(ticker);
    const subs = await getCompanySubmissions(ticker);
    const filing = subs.filings.find((f) => f.form === "10-K");
    if (!filing) return { code: "NOT_FOUND", message: `No 10-K filings found for ${ticker}`, status: 404 };
    return buildFilingResult(ticker, "10-K", cik, name, filing);
  } catch (error) {
    return toSecError(error);
  }
}

export async function getLatest10Q(ticker: string): Promise<Latest10KResult | SecError> {
  try {
    const { cik, name } = await getCIKFromTicker(ticker);
    const subs = await getCompanySubmissions(ticker);
    const filing = subs.filings.find((f) => f.form === "10-Q");
    if (!filing) return { code: "NOT_FOUND", message: `No 10-Q filings found for ${ticker}`, status: 404 };
    return buildFilingResult(ticker, "10-Q", cik, name, filing);
  } catch (error) {
    return toSecError(error);
  }
}

export async function extractSection(
  filingUrl: string,
  sectionName: string,
): Promise<ExtractedSection | SecError> {
  try {
    const res = await fetch(filingUrl, {
      headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain,*/*" },
    });
    if (!res.ok) return { code: "FETCH_ERROR", message: `Failed to fetch filing: ${res.status}`, status: res.status };

    const html = await res.text();
    const text = stripHtml(html);
    const content = extractItemSection(text, sectionName);

    return {
      accessionNo: filingUrl,
      section: sectionName,
      content,
      contentLength: content.length,
    };
  } catch (error) {
    return toSecError(error);
  }
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#\d+;/g, (m) => String.fromCharCode(parseInt(m.slice(2, -1))))
    .replace(/\s+/g, " ")
    .trim();
}

function extractItemSection(text: string, item: string): string {
  const esc = item.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const startPat = new RegExp(`(?:^|\\n)\\s*Item\\s+${esc}[.\\s–-]`, "im");
  const startMatch = text.match(startPat);
  if (!startMatch) return `[Section Item ${item} not found in filing document]`;

  const startIdx = startMatch.index!;
  const afterHeader = startIdx + startMatch[0].length;
  const numMatch = item.match(/^(\d+)([A-Z]?)$/);
  if (!numMatch) return text.slice(startIdx).trim();

  const num = parseInt(numMatch[1]);
  const letter = numMatch[2];

  let nextPat: RegExp;
  if (letter) {
    const nextLetter = String.fromCharCode(letter.charCodeAt(0) + 1);
    nextPat = new RegExp(`(?:^|\\n)\\s*Item\\s+${num}${nextLetter}[.\\s–-]`, "im");
  } else {
    nextPat = new RegExp(`(?:^|\\n)\\s*Item\\s+(?:${num}[A-Z]|${num + 1}|${num + 1}[A-Z])[.\\s–-]`, "im");
  }

  const remaining = text.slice(afterHeader);
  const nextMatch = remaining.match(nextPat);
  const endIdx = nextMatch ? afterHeader + nextMatch.index! : text.length;

  return text.slice(startIdx, endIdx).trim();
}

export async function getXbrlStatements(ticker: string): Promise<Record<string, unknown> | SecError> {
  try {
    const facts = await getCompanyFacts(ticker);
    return facts as unknown as Record<string, unknown>;
  } catch (error) {
    return toSecError(error);
  }
}
