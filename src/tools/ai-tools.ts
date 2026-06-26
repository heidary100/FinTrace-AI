import { tool, zodSchema } from "ai";
import { z } from "zod";
import {
  searchLatest10K,
  getLatest10Q,
} from "@/services/sec-edgar.service";
import { extractFinancials } from "@/services/sec-financials.service";
import { calculateFinancialRatios } from "./financial-ratios";
import { calculateGrowthMetrics } from "./calculate-growth-metrics";

export const searchLatest10KTool = tool({
  description:
    "Search the SEC EDGAR database for the latest 10-K annual report filing for " +
    "a given stock ticker. Returns company name, CIK, filing date, and document URLs.",
  inputSchema: zodSchema(
    z.object({
      ticker: z.string().describe("Stock ticker symbol (e.g. AAPL, MSFT)"),
    }),
  ),
  async execute({ ticker }) {
    const result = await searchLatest10K(ticker);
    if ("code" in result) throw new Error(result.message);
    return result;
  },
});

export const getLatest10QTool = tool({
  description:
    "Search the SEC EDGAR database for the latest 10-Q quarterly report filing " +
    "for a stock ticker. Useful for getting more recent quarterly data.",
  inputSchema: zodSchema(
    z.object({
      ticker: z.string().describe("Stock ticker symbol (e.g. AAPL, MSFT)"),
    }),
  ),
  async execute({ ticker }) {
    const result = await getLatest10Q(ticker);
    if ("code" in result) throw new Error(result.message);
    return result;
  },
});

export const extractFinancialDataTool = tool({
  description:
    "Fetch structured financial data from SEC EDGAR XBRL company facts for " +
    "a given ticker. Returns normalized arrays (revenue, netIncome, assets, " +
    "liabilities, cashFlow) aligned by fiscal year from the latest annual periods.",
  inputSchema: zodSchema(
    z.object({
      ticker: z.string().describe("Stock ticker symbol (e.g. AAPL, MSFT)"),
    }),
  ),
  async execute({ ticker }) {
    return extractFinancials(ticker);
  },
});

export const calculateFinancialRatiosTool = tool({
  description:
    "Calculate key financial ratios from financial statement figures. " +
    "Returns profitability, liquidity, leverage, efficiency, and cash flow ratios. " +
    "Provide numeric values for as many fields as available.",
  inputSchema: zodSchema(
    z.object({
      ticker: z.string().describe("Stock ticker symbol"),
      revenue: z.number().optional().describe("Total revenue"),
      netIncome: z.number().optional().describe("Net income"),
      totalAssets: z.number().optional().describe("Total assets"),
      totalLiabilities: z.number().optional().describe("Total liabilities"),
      currentAssets: z.number().optional().describe("Current assets"),
      currentLiabilities: z.number().optional().describe("Current liabilities"),
      operatingCashFlow: z.number().optional().describe("Operating cash flow"),
      shareholdersEquity: z.number().optional().describe("Shareholders equity"),
    }),
  ),
  async execute(input) {
    return calculateFinancialRatios.execute(input);
  },
});

export const calculateGrowthMetricsTool = tool({
  description:
    "Calculate growth metrics (YoY, CAGR, average) for revenue, net income, " +
    "and total assets across multiple periods. Provide an array with oldest period first.",
  inputSchema: zodSchema(
    z.object({
      ticker: z.string().describe("Stock ticker symbol"),
      periods: z.array(
        z.object({
          label: z.string().describe("Period label (e.g. 2023, Q1 2024)"),
          revenue: z.number().optional().describe("Revenue for this period"),
          netIncome: z.number().optional().describe("Net income for this period"),
          totalAssets: z.number().optional().describe("Total assets for this period"),
        }),
      ).describe("Array of periods, oldest first"),
    }),
  ),
  async execute(input) {
    return calculateGrowthMetrics(input);
  },
});

export const agentTools = {
  searchLatest10K: searchLatest10KTool,
  getLatest10Q: getLatest10QTool,
  extractFinancialData: extractFinancialDataTool,
  calculateFinancialRatios: calculateFinancialRatiosTool,
  calculateGrowthMetrics: calculateGrowthMetricsTool,
};
