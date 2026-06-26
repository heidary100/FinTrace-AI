import secApi from "sec-api";
import type {
  SecQueryResult,
  Latest10KResult,
  ExtractedSection,
  SecError,
} from "@/types/sec";

const MAX_RETRIES = 3;
const RETRY_DELAY_MS = 1000;

function init(): void {
  const apiKey = process.env.SEC_API_KEY;
  if (!apiKey) throw new Error("SEC_API_KEY environment variable is required");
  secApi.setApiKey(apiKey);
}

function toSecError(error: unknown): SecError {
  if (error instanceof Error) {
    return { code: "SEC_API_ERROR", message: error.message, status: 500 };
  }
  return { code: "SEC_UNKNOWN_ERROR", message: "An unknown error occurred", status: 500 };
}

async function withRetry<T>(fn: () => Promise<T>, label: string): Promise<T> {
  let lastError: unknown;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < MAX_RETRIES) {
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * attempt));
      }
    }
  }

  const msg = lastError instanceof Error ? lastError.message : `${label} failed after ${MAX_RETRIES} attempts`;
  throw new Error(msg);
}

export async function searchLatest10K(
  ticker: string,
): Promise<Latest10KResult | SecError> {
  try {
    init();

    const result = await withRetry(
      () =>
        secApi.queryApi.getFilings({
          query: `ticker:${ticker.toUpperCase()} AND formType:"10-K"`,
          from: "0",
          size: "1",
          sort: [{ filedAt: { order: "desc" } }],
        }),
      `searchLatest10K(${ticker})`,
    ) as SecQueryResult;

    if (!result?.filings?.length) {
      return {
        code: "NOT_FOUND",
        message: `No 10-K filings found for ${ticker}`,
        status: 404,
      };
    }

    const filing = result.filings[0];

    return {
      ticker: ticker.toUpperCase(),
      companyName: filing.companyName ?? filing.companyNameLong ?? ticker,
      cik: filing.cik ?? "",
      filing,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function getLatest10Q(
  ticker: string,
): Promise<Latest10KResult | SecError> {
  try {
    init();

    const result = await withRetry(
      () =>
        secApi.queryApi.getFilings({
          query: `ticker:${ticker.toUpperCase()} AND formType:"10-Q"`,
          from: "0",
          size: "1",
          sort: [{ filedAt: { order: "desc" } }],
        }),
      `getLatest10Q(${ticker})`,
    ) as SecQueryResult;

    if (!result?.filings?.length) {
      return {
        code: "NOT_FOUND",
        message: `No 10-Q filings found for ${ticker}`,
        status: 404,
      };
    }

    const filing = result.filings[0];

    return {
      ticker: ticker.toUpperCase(),
      companyName: filing.companyName ?? filing.companyNameLong ?? ticker,
      cik: filing.cik ?? "",
      filing,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function extractSection(
  accessionNoOrUrl: string,
  sectionName: string,
): Promise<ExtractedSection | SecError> {
  try {
    init();

    let filingUrl = accessionNoOrUrl;

    if (!filingUrl.startsWith("http")) {
      const result = await withRetry(
        () =>
          secApi.queryApi.getFilings({
            query: `accessionNo:"${accessionNoOrUrl}"`,
            from: "0",
            size: "1",
          }),
        `extractSection lookup(${accessionNoOrUrl})`,
      ) as SecQueryResult;

      if (!result?.filings?.length) {
        return {
          code: "NOT_FOUND",
          message: `Filing not found: ${accessionNoOrUrl}`,
          status: 404,
        };
      }

      filingUrl = result.filings[0].linkToHtml ?? result.filings[0].linkToTxt ?? "";
      if (!filingUrl) {
        return {
          code: "NO_URL",
          message: `No document URL available for filing ${accessionNoOrUrl}`,
          status: 500,
        };
      }
    }

    const content = await withRetry(
      () => secApi.extractorApi.getSection(filingUrl, sectionName, "text"),
      `extractSection(${sectionName})`,
    );

    return {
      accessionNo: accessionNoOrUrl.startsWith("http")
        ? accessionNoOrUrl
        : accessionNoOrUrl,
      section: sectionName,
      content: typeof content === "string" ? content : String(content ?? ""),
      contentLength: typeof content === "string" ? content.length : 0,
    };
  } catch (error) {
    return toSecError(error);
  }
}

export async function getXbrlStatements(
  accessionNo: string,
): Promise<unknown | SecError> {
  try {
    init();

    const data = await withRetry(
      () => secApi.xbrlApi.xbrlToJson({ accessionNo }),
      `getXbrlStatements(${accessionNo})`,
    );

    return data;
  } catch (error) {
    return toSecError(error);
  }
}
