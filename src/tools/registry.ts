import type { AgentTool } from "@/agents/framework";
import {
  searchLatest10K,
  extractSection,
  getXbrlStatements,
} from "@/services/sec-edgar.service";
import { calculateFinancialRatios } from "./financial-ratios";

export const searchLatest10KTool: AgentTool = {
  name: "searchLatest10K",
  description:
    "Search for the latest 10-K SEC filing for a given stock ticker. " +
    "Returns filing metadata including company name, CIK, filing dates, and document URLs.",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    return searchLatest10K(input.ticker);
  },
};

export const extractFinancialStatementsTool: AgentTool = {
  name: "extractFinancialStatements",
  description:
    "Locate the latest 10-K filing for a ticker and extract Item 8 " +
    "(Financial Statements and Supplementary Data).",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    const filing = await searchLatest10K(input.ticker);
    if ("code" in filing) return filing;

    return extractSection(filing.filing.linkToHtml, "8");
  },
};

export const extractRiskFactorsTool: AgentTool = {
  name: "extractRiskFactors",
  description:
    "Locate the latest 10-K filing for a ticker and extract Item 1A " +
    "(Risk Factors).",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    const filing = await searchLatest10K(input.ticker);
    if ("code" in filing) return filing;

    return extractSection(filing.filing.linkToHtml, "1A");
  },
};

export const extractManagementDiscussionTool: AgentTool = {
  name: "extractManagementDiscussion",
  description:
    "Locate the latest 10-K filing for a ticker and extract Item 7 " +
    "(Management's Discussion and Analysis of Financial Condition).",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    const filing = await searchLatest10K(input.ticker);
    if ("code" in filing) return filing;

    return extractSection(filing.filing.linkToHtml, "7");
  },
};

export const getXbrlStatementsTool: AgentTool = {
  name: "getXbrlStatements",
  description:
    "Fetch XBRL financial facts for a given ticker from the SEC Company Facts API. " +
    "Returns structured US-GAAP facts including income statement, balance sheet, " +
    "and cash flow data.",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    return getXbrlStatements(input.ticker);
  },
};

export const builtinTools: AgentTool[] = [
  searchLatest10KTool,
  extractFinancialStatementsTool,
  extractRiskFactorsTool,
  extractManagementDiscussionTool,
  getXbrlStatementsTool,
  calculateFinancialRatios,
];
