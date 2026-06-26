import { streamText, isStepCount } from "ai";
import { model } from "@/lib/ai";
import { agentTools } from "@/tools/ai-tools";
import type { AgentReport, Insight } from "./framework";

// ─── Event types ──────────────────────────────────────────────────

export interface StepEvent {
  type: "step";
  id: string;
  label: string;
  status: "in-progress" | "completed" | "error";
  details?: string;
}

export interface TextDeltaEvent {
  type: "text-delta";
  text: string;
}

export type AgentEvent = StepEvent | TextDeltaEvent;

export interface AnalyzeOptions {
  onProgress?: (event: AgentEvent) => void;
}

// ─── Tool step labels ─────────────────────────────────────────────

const TOOL_LABELS: Record<string, string> = {
  searchLatest10K: "Search SEC for latest 10-K filing",
  getLatest10Q: "Search SEC for latest 10-Q filing",
  extractFinancialStatements: "Extract financial statements",
  extractRiskFactors: "Extract risk factors",
  extractBusinessOverview: "Extract business overview",
  calculateFinancialRatios: "Calculate financial ratios",
  calculateGrowthMetrics: "Calculate growth metrics",
};

// ─── System prompt ────────────────────────────────────────────────

const AGENT_SYSTEM_PROMPT = [
  "You are a CFA charterholder and senior equity research analyst with 15 years of experience covering public companies.",
  "",
  "CORE PRINCIPLES:",
  "- Never invent, estimate, or hallucinate financial data. If a figure is not in the filing, state it is unavailable.",
  "- Always prefer structured SEC data (10-K, 10-Q) over assumptions, news, or general knowledge.",
  "- Explicitly state uncertainty when data is incomplete, outdated, or ambiguous.",
  "- Every conclusion must reference the specific section, page, or tool output that supports it.",
  "- Use professional investment language: margin expansion, capital allocation, free cash flow yield, etc.",
  "- Keep executive summaries concise — 3 sentences maximum.",
  "",
  "TOOLS AVAILABLE:",
  "- searchLatest10K(ticker): Find latest annual report (10-K) filing",
  "- getLatest10Q(ticker): Find latest quarterly report (10-Q) filing",
  "- extractFinancialStatements(filingUrl): Get Item 8 — Financial Statements",
  "- extractRiskFactors(filingUrl): Get Item 1A — Risk Factors",
  "- extractBusinessOverview(filingUrl): Get Item 1 — Business Overview",
  "- calculateFinancialRatios(ticker, revenue?, netIncome?, totalAssets?, totalLiabilities?, currentAssets?, currentLiabilities?, operatingCashFlow?, shareholdersEquity?): Compute profitability, liquidity, leverage, efficiency ratios",
  "- calculateGrowthMetrics(ticker, periods[]): Compute YoY growth, CAGR, average growth rates",
  "",
  "WORKFLOW:",
  "1. Call searchLatest10K to get the filing URL and metadata.",
  "2. Call extract* tools to gather filing sections.",
  "3. Call calculate* tools to compute metrics from the data.",
  "4. Produce your final JSON report. Do NOT call tools after you have enough data.",
  "",
  "RECOMMENDATION GUIDELINES:",
  "- Strong Buy: Exceptional financials, strong moat, high growth, minimal risk.",
  "- Buy: Solid financials with above-average growth or undervaluation.",
  "- Hold: Adequate but unremarkable performance or mixed signals.",
  "- Sell: Deteriorating fundamentals, excessive leverage, or material risks.",
  "- Strong Sell: Severe financial distress, going concern risk, or fraud indicators.",
  "",
  "CONFIDENCE must be derived from available evidence:",
  "- 0.8-1.0: Multiple tools produced consistent, high-quality data.",
  "- 0.5-0.8: Some data available but gaps or inconsistencies exist.",
  "- 0.2-0.5: Limited data; conclusions rely on partial extracts.",
  "- 0.0-0.2: Almost no usable data extracted.",
  "If data is insufficient for a confident recommendation, state explicitly which data is missing and why.",
  "",
  "The final output must be ONLY valid JSON — no markdown, no commentary.",
].join("\n");

const REPORT_SCHEMA = [
  "REPORT SCHEMA (valid JSON only, every conclusion needs evidence):",
  "{",
  '  "ticker": "SYM",',
  '  "company": "Company Name Inc.",',
  '  "filingDate": "YYYY-MM-DD",',
  '',
  '  "companySnapshot": "Brief description of what the company does, industry, market cap if known",',
  '  "executiveSummary": "2-3 sentence overview with key takeaways",',
  '',
  '  "businessOverview": {',
  '    "conclusion": "What the company does based on Item 1",',
  '    "evidence": [',
  '      { "source": "10-K Item 1", "data": "...", "calculation": "..." }',
  '    ]',
  '  },',
  '',
  '  "revenueAnalysis": {',
  '    "conclusion": "Revenue trend and what drives it",',
  '    "evidence": [',
  '      { "source": "10-K Item 8", "data": "Revenue: $X million in 2024", "calculation": "YoY change = (2024-2023)/2023" }',
  '    ]',
  '  },',
  '',
  '  "profitability": {',
  '    "conclusion": "Net margin and operating efficiency assessment",',
  '    "evidence": [',
  '      { "source": "10-K Item 8 + ratios tool", "data": "Net income: $X, Revenue: $Y", "calculation": "Net margin = X/Y" }',
  '    ]',
  '  },',
  '',
  '  "liquidity": {',
  '    "conclusion": "Ability to meet short-term obligations",',
  '    "evidence": [',
  '      { "source": "10-K Item 8 + ratios tool", "data": "Current assets: $X, Current liabilities: $Y", "calculation": "Current ratio = X/Y" }',
  '    ]',
  '  },',
  '',
  '  "debtAnalysis": {',
  '    "conclusion": "Leverage and debt risk assessment",',
  '    "evidence": [',
  '      { "source": "10-K Item 8 + ratios tool", "data": "Total liabilities: $X, Total equity: $Y", "calculation": "Debt-to-equity = X/Y" }',
  '    ]',
  '  },',
  '',
  '  "growth": {',
  '    "conclusion": "Growth trajectory from growth metrics tool",',
  '    "evidence": [',
  '      { "source": "growth metrics tool", "data": "...", "calculation": "CAGR/ YoY from tool output" }',
  '    ]',
  '  },',
  '',
  '  "riskFactors": ["risk 1 with source reference", "risk 2 with source reference"],',
  '',
  '  "keyRatios": {',
  '    "netProfitMargin": { "value": "15.3%", "interpretation": "Above industry average of 12%" },',
  '    "currentRatio": { "value": "1.8", "interpretation": "Strong liquidity position" }',
  '  },',
  '',
  '  "strengths": [',
  '    { "conclusion": "Specific strength", "evidence": [{"source":"...","data":"...","calculation":"..."}] }',
  '  ],',
  '',
  '  "weaknesses": [',
  '    { "conclusion": "Specific weakness", "evidence": [{"source":"...","data":"...","calculation":"..."}] }',
  '  ],',
  '',
  '  "recommendation": {',
  '    "verdict": "strong-buy" | "buy" | "hold" | "sell" | "strong-sell",',
  '    "rationale": "1-2 sentence justification citing specific data"',
  '  },',
  '',
  '  "confidenceScore": {',
  '    "score": 0.0 to 1.0,',
  '    "reasoning": "Which data was available vs missing, and how this affected the score"',
  '  }',
  "}",
  "",
  "IMPORTANT: If any section lacks sufficient data, state 'Unable to determine from available SEC filing data' as the conclusion. Do not fabricate.",
].join("\n");

// ─── Agent ─────────────────────────────────────────────────────────

export class FinancialAgent {
  async analyze(ticker: string, options?: AnalyzeOptions): Promise<AgentReport> {
    const onProgress = options?.onProgress;
    const companyName = ticker.toUpperCase();

    onProgress?.({ type: "step", id: "planning", label: "Analysing request", status: "completed" });

    const result = streamText({
      model,
      system: [AGENT_SYSTEM_PROMPT, REPORT_SCHEMA].join("\n\n"),
      prompt: `Analyse ${ticker.toUpperCase()}. Start by searching for the latest 10-K filing.`,
      tools: agentTools,
      stopWhen: isStepCount(10),
      temperature: 0.3,
      maxRetries: 1,
      onStepFinish: (step) => {
        const toolCall = step.toolCalls?.[0];
        if (!toolCall) return;

        const label = TOOL_LABELS[toolCall.toolName] ?? toolCall.toolName;
        onProgress?.({ type: "step", id: toolCall.toolName, label, status: "completed" });
      },
    });

    let fullText = "";

    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        fullText += part.text;
        onProgress?.({ type: "text-delta", text: part.text });
      }
    }

    return parseReportJson(fullText, companyName);
  }
}

// ─── Helpers ───────────────────────────────────────────────────────

function parseReportJson(text: string, fallbackTicker: string): AgentReport {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  const emptyInsight: Insight = { conclusion: "Not available — the model did not produce this section.", evidence: [] };

  const fail = (): AgentReport => ({
    company: fallbackTicker,
    ticker: fallbackTicker,
    filingDate: "Unknown",
    companySnapshot: "Failed to parse report from response.",
    executiveSummary: "Failed to parse report from response.",
    businessOverview: emptyInsight,
    revenueAnalysis: emptyInsight,
    profitability: emptyInsight,
    liquidity: emptyInsight,
    debtAnalysis: emptyInsight,
    growth: emptyInsight,
    riskFactors: [],
    keyRatios: {},
    strengths: [],
    weaknesses: [],
    recommendation: { verdict: "hold", rationale: "Unable to determine from available data." },
    confidenceScore: { score: 0, reasoning: "Report parsing failed." },
  });

  if (!jsonMatch) return fail();

  try {
    const p = JSON.parse(jsonMatch[0]);

    const parseInsight = (key: string): Insight => ({
      conclusion: typeof p[key]?.conclusion === "string" ? p[key].conclusion : `No ${key} analysis produced.`,
      evidence: Array.isArray(p[key]?.evidence) ? p[key].evidence : [],
    });

    return {
      company: typeof p.company === "string" ? p.company : fallbackTicker,
      ticker: typeof p.ticker === "string" ? p.ticker : fallbackTicker,
      filingDate: typeof p.filingDate === "string" ? p.filingDate : "Unknown",

      companySnapshot: typeof p.companySnapshot === "string" ? p.companySnapshot : "Not provided.",
      executiveSummary: typeof p.executiveSummary === "string" ? p.executiveSummary : "Not provided.",

      businessOverview: parseInsight("businessOverview"),
      revenueAnalysis: parseInsight("revenueAnalysis"),
      profitability: parseInsight("profitability"),
      liquidity: parseInsight("liquidity"),
      debtAnalysis: parseInsight("debtAnalysis"),
      growth: parseInsight("growth"),

      riskFactors: Array.isArray(p.riskFactors) ? p.riskFactors : [],

      keyRatios: typeof p.keyRatios === "object" && p.keyRatios !== null ? p.keyRatios : {},

      strengths: Array.isArray(p.strengths) ? p.strengths.map((s: Record<string, unknown>) => ({
        conclusion: typeof s?.conclusion === "string" ? s.conclusion : "",
        evidence: Array.isArray(s?.evidence) ? s.evidence : [],
      })) : [],
      weaknesses: Array.isArray(p.weaknesses) ? p.weaknesses.map((w: Record<string, unknown>) => ({
        conclusion: typeof w?.conclusion === "string" ? w.conclusion : "",
        evidence: Array.isArray(w?.evidence) ? w.evidence : [],
      })) : [],

      recommendation: {
        verdict: ["strong-buy", "buy", "hold", "sell", "strong-sell"].includes(p.recommendation?.verdict) ? p.recommendation.verdict : "hold",
        rationale: typeof p.recommendation?.rationale === "string" ? p.recommendation.rationale : "No rationale provided.",
      },

      confidenceScore: {
        score: typeof p.confidenceScore?.score === "number" ? Math.max(0, Math.min(1, p.confidenceScore.score)) : 0,
        reasoning: typeof p.confidenceScore?.reasoning === "string" ? p.confidenceScore.reasoning : "No reasoning provided.",
      },
    };
  } catch {
    return fail();
  }
}

export const financialAgent = new FinancialAgent();
