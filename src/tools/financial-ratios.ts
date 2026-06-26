import type { AgentTool, ToolInput } from "@/agents/framework";

interface RatioInput extends ToolInput {
  ticker: string;
  revenue?: number;
  netIncome?: number;
  totalAssets?: number;
  totalLiabilities?: number;
  currentAssets?: number;
  currentLiabilities?: number;
  operatingCashFlow?: number;
  shareholdersEquity?: number;
}

interface FinancialRatios {
  ticker: string;
  profitability: {
    netProfitMargin: number | null;
    returnOnAssets: number | null;
    returnOnEquity: number | null;
  };
  liquidity: {
    currentRatio: number | null;
  };
  leverage: {
    debtToEquity: number | null;
  };
  efficiency: {
    assetTurnover: number | null;
  };
  cashFlow: {
    operatingCashFlowRatio: number | null;
  };
}

export const calculateFinancialRatios: AgentTool<RatioInput, FinancialRatios> = {
  name: "calculateFinancialRatios",
  description:
    "Calculate key financial ratios from extracted financial statement data",
  inputSchema: {
    ticker: "Stock ticker symbol",
    revenue: "Total revenue from income statement",
    netIncome: "Net income from income statement",
    totalAssets: "Total assets from balance sheet",
    totalLiabilities: "Total liabilities from balance sheet",
    currentAssets: "Current assets from balance sheet",
    currentLiabilities: "Current liabilities from balance sheet",
    operatingCashFlow: "Operating cash flow from cash flow statement",
    shareholdersEquity: "Shareholders equity from balance sheet",
  },
  async execute(input: RatioInput): Promise<FinancialRatios> {
    const {
      ticker,
      revenue,
      netIncome,
      totalAssets,
      totalLiabilities,
      currentAssets,
      currentLiabilities,
      operatingCashFlow,
      shareholdersEquity,
    } = input;

    const safeDivide = (a: number | null | undefined, b: number | null | undefined): number | null => {
      if (a == null || b == null || b === 0) return null;
      return Math.round((a / b) * 100) / 100;
    };

    return {
      ticker: ticker.toUpperCase(),
      profitability: {
        netProfitMargin: safeDivide(netIncome, revenue),
        returnOnAssets: safeDivide(netIncome, totalAssets),
        returnOnEquity: safeDivide(netIncome, shareholdersEquity),
      },
      liquidity: {
        currentRatio: safeDivide(currentAssets, currentLiabilities),
      },
      leverage: {
        debtToEquity: safeDivide(totalLiabilities, shareholdersEquity),
      },
      efficiency: {
        assetTurnover: safeDivide(revenue, totalAssets),
      },
      cashFlow: {
        operatingCashFlowRatio: safeDivide(operatingCashFlow, currentLiabilities),
      },
    };
  },
};
