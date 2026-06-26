import { secEdgarApi } from "sec-edgar-api";
import type {
  FilingListItemTranslated,
} from "sec-edgar-api";
import type {
  SecFiling,
  Latest10KResult,
  FilingDocument,
  RiskFactorsSection,
  ManagementDiscussionSection,
  FinancialStatementsSection,
  SecError,
} from "@/types/sec";

const USER_AGENT =
  process.env.SEC_USER_AGENT ??
  "Finance Intelligence Agent (contact@example.com)";

function getApi() {
  return secEdgarApi;
}

function toSecError(error: unknown): SecError {
  if (error instanceof Error) {
    return {
      code: "SEC_API_ERROR",
      message: error.message,
      status: 500,
    };
  }
  return {
    code: "SEC_UNKNOWN_ERROR",
    message: "An unknown error occurred",
    status: 500,
  };
}

function toSecFiling(item: FilingListItemTranslated): SecFiling {
  return {
    accessionNumber: item.accessionNumber,
    filingDate: item.filingDate,
    reportDate: item.reportDate,
    form: item.form,
    primaryDocument: item.primaryDocument,
    url: item.url,
    urlPrimaryDocument: item.urlPrimaryDocument,
    size: item.size,
  };
}

function stripHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#\d+;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractSection(
  text: string,
  itemPattern: RegExp,
  nextItemPattern: RegExp,
): string {
  const lines = text.split("\n");
  let startIndex = -1;
  let endIndex = lines.length;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (startIndex === -1 && itemPattern.test(line)) {
      startIndex = i;
      continue;
    }
    if (startIndex !== -1 && nextItemPattern.test(line)) {
      endIndex = i;
      break;
    }
  }

  if (startIndex === -1) return "";

  return lines
    .slice(startIndex + 1, endIndex)
    .join("\n")
    .trim();
}

function extractFileNumber(accessionNumber: string): string {
  return accessionNumber.replace(/-/g, "");
}

export async function searchLatest10K(
  ticker: string,
): Promise<Latest10KResult | SecError> {
  try {
    const api = getApi();
    const { submissionList, filings } = await api.getSubmissions({
      symbol: ticker.toUpperCase(),
    });

    const tenKFilings = filings.filter(
      (f) => f.form === "10-K" || f.form === "10-K/A",
    );

    if (tenKFilings.length === 0) {
      return {
        code: "NOT_FOUND",
        message: `No 10-K filings found for ${ticker}`,
        status: 404,
      };
    }

    tenKFilings.sort(
      (a, b) =>
        new Date(b.reportDate).getTime() - new Date(a.reportDate).getTime(),
    );

    const latest = tenKFilings[0];

    return {
      ticker: ticker.toUpperCase(),
      companyName: submissionList.name,
      cik: String(submissionList.cik).padStart(10, "0"),
      filing: toSecFiling(latest),
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function downloadLatest10K(
  ticker: string,
): Promise<FilingDocument | SecError> {
  try {
    const searchResult = await searchLatest10K(ticker);

    if ("code" in searchResult) {
      return searchResult;
    }

    const api = getApi();
    const content = await api.getDocument({
      url: searchResult.filing.urlPrimaryDocument,
    });

    return {
      ticker: searchResult.ticker,
      filing: searchResult.filing,
      content,
      contentLength: content.length,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function extractRiskFactors(
  ticker: string,
): Promise<RiskFactorsSection | SecError> {
  try {
    const doc = await downloadLatest10K(ticker);

    if ("code" in doc) {
      return doc;
    }

    const text = stripHtml(doc.content);
    const patterns = [
      /item\s*1a\.?\s*[:\-–—]?\s*risk\s+factors/i,
      /item\s*1a[:\-–—]\s*risk\s+factors/i,
    ];

    const nextItemPattern = /item\s+\d+[a-z]?\.?\s*[:\-–—]?\s/i;

    let content = "";
    for (const pattern of patterns) {
      content = extractSection(text, pattern, nextItemPattern);
      if (content) break;
    }

    // Fall back to line-by-line search
    if (!content) {
      const lines = text.split("\n");
      let capturing = false;
      const captured: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (
          !capturing &&
          /item\s+1a/i.test(trimmed) &&
          /risk/i.test(trimmed)
        ) {
          capturing = true;
          continue;
        }
        if (capturing) {
          if (/item\s+\d+[a-z]?\.?\s/i.test(trimmed) && captured.length > 10) {
            break;
          }
          captured.push(trimmed);
        }
      }
      content = captured.join("\n").trim();
    }

    return {
      ticker: doc.ticker,
      filingDate: doc.filing.filingDate,
      section: "Item 1A — Risk Factors",
      content,
      contentLength: content.length,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function extractManagementDiscussion(
  ticker: string,
): Promise<ManagementDiscussionSection | SecError> {
  try {
    const doc = await downloadLatest10K(ticker);

    if ("code" in doc) {
      return doc;
    }

    const text = stripHtml(doc.content);
    const patterns = [
      /item\s*7\.?\s*[:\-–—]?\s*(management'?s?\s*discussion|financial\s*condition)/i,
      /item\s*7[:\-–—]\s*(management'?s?\s*discussion|financial\s*condition)/i,
    ];

    const nextItemPattern = /item\s+\d+[a-z]?\.?\s*[:\-–—]?\s/i;

    let content = "";
    for (const pattern of patterns) {
      content = extractSection(text, pattern, nextItemPattern);
      if (content) break;
    }

    if (!content) {
      const lines = text.split("\n");
      let capturing = false;
      const captured: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (
          !capturing &&
          /item\s+7/i.test(trimmed) &&
          /(management|discussion|financial\s*condition)/i.test(trimmed)
        ) {
          capturing = true;
          continue;
        }
        if (capturing) {
          if (/item\s+\d+[a-z]?\.?\s/i.test(trimmed) && captured.length > 10) {
            break;
          }
          captured.push(trimmed);
        }
      }
      content = captured.join("\n").trim();
    }

    return {
      ticker: doc.ticker,
      filingDate: doc.filing.filingDate,
      section: "Item 7 — Management's Discussion and Analysis",
      content,
      contentLength: content.length,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function extractFinancialStatements(
  ticker: string,
): Promise<FinancialStatementsSection | SecError> {
  try {
    const doc = await downloadLatest10K(ticker);

    if ("code" in doc) {
      return doc;
    }

    const text = stripHtml(doc.content);
    const patterns = [
      /item\s*8\.?\s*[:\-–—]?\s*financial\s*statements/i,
      /item\s*8[:\-–—]\s*financial\s*statements/i,
    ];

    const nextItemPattern = /item\s+\d+[a-z]?\.?\s*[:\-–—]?\s/i;

    let content = "";
    for (const pattern of patterns) {
      content = extractSection(text, pattern, nextItemPattern);
      if (content) break;
    }

    if (!content) {
      const lines = text.split("\n");
      let capturing = false;
      const captured: string[] = [];
      for (const line of lines) {
        const trimmed = line.trim();
        if (
          !capturing &&
          /item\s+8/i.test(trimmed) &&
          /financial\s*statements/i.test(trimmed)
        ) {
          capturing = true;
          continue;
        }
        if (capturing) {
          if (/item\s+\d+[a-z]?\.?\s/i.test(trimmed) && captured.length > 10) {
            break;
          }
          captured.push(trimmed);
        }
      }
      content = captured.join("\n").trim();
    }

    return {
      ticker: doc.ticker,
      filingDate: doc.filing.filingDate,
      section: "Item 8 — Financial Statements and Supplementary Data",
      content,
      contentLength: content.length,
    };
  } catch (error) {
    return toSecError(error);
  }
}
