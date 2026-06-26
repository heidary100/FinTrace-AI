import type { AgentTool } from "@/agents/framework";
import {
  searchLatest10K as secSearchLatest10K,
  extractFinancialStatements as secExtractFinancialStatements,
  extractRiskFactors as secExtractRiskFactors,
} from "@/services/sec";
import { calculateFinancialRatios } from "./financial-ratios";

export const searchLatest10KTool: AgentTool = {
  name: "searchLatest10K",
  description:
    "Search for the latest 10-K SEC filing for a given stock ticker. " +
    "Returns filing metadata including company name, CIK, filing dates, and document URLs.",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    return secSearchLatest10K(input.ticker);
  },
};

export const extractFinancialStatementsTool: AgentTool = {
  name: "extractFinancialStatements",
  description:
    "Download the latest 10-K filing and extract Item 8 (Financial Statements & Supplementary Data). " +
    "Returns the raw financial statement text.",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    return secExtractFinancialStatements(input.ticker);
  },
};

export const extractRiskFactorsTool: AgentTool = {
  name: "extractRiskFactors",
  description:
    "Download the latest 10-K filing and extract Item 1A (Risk Factors). " +
    "Returns the risk factors section content.",
  inputSchema: { ticker: "Stock ticker symbol (e.g. AAPL, MSFT)" },
  async execute(input: { ticker: string }) {
    return secExtractRiskFactors(input.ticker);
  },
};

export const builtinTools: AgentTool[] = [
  searchLatest10KTool,
  extractFinancialStatementsTool,
  extractRiskFactorsTool,
  calculateFinancialRatios,
];
