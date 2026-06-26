import { streamText, isStepCount } from "ai";
import { model } from "@/lib/ai";
import { agentTools } from "@/tools/ai-tools";
import type { AgentReport } from "./framework";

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
  "You are a financial intelligence agent. Your goal is to analyse a public company and produce a structured investment report.",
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
  "4. After gathering sufficient data, produce your final JSON report.",
  "",
  "Do NOT call tools after you have enough data to produce the report.",
  "The final output must be ONLY valid JSON — no markdown, no commentary.",
].join("\n");

const REPORT_SCHEMA = [
  "FINAL REPORT SCHEMA (must be valid JSON only):",
  "{",
  '  "summary": "2-3 sentence analysis overview",',
  '  "strengths": ["strength 1", "strength 2"],',
  '  "weaknesses": ["weakness 1", "weakness 2"],',
  '  "financialHealth": "strong" | "moderate" | "weak",',
  '  "risks": ["risk 1", "risk 2"],',
  '  "recommendation": "buy" | "hold" | "sell",',
  '  "confidence": 0.0 to 1.0',
  "}",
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

function parseReportJson(text: string, fallbackCompany: string): AgentReport {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { company: fallbackCompany, summary: "Failed to parse report from response", strengths: [], weaknesses: [], financialHealth: "unknown", risks: [], recommendation: "neutral", confidence: 0 };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const healths = ["strong", "moderate", "weak", "unknown"] as const;
    const recs = ["buy", "hold", "sell", "neutral", "unknown"] as const;

    return {
      company: fallbackCompany,
      summary: String(parsed.summary ?? ""),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      financialHealth: healths.includes(parsed.financialHealth) ? parsed.financialHealth : "unknown",
      risks: Array.isArray(parsed.risks) ? parsed.risks : [],
      recommendation: recs.includes(parsed.recommendation) ? parsed.recommendation : "neutral",
      confidence: typeof parsed.confidence === "number" ? Math.max(0, Math.min(1, parsed.confidence)) : 0,
    };
  } catch {
    return { company: fallbackCompany, summary: "Failed to parse report JSON", strengths: [], weaknesses: [], financialHealth: "unknown", risks: [], recommendation: "neutral", confidence: 0 };
  }
}

export const financialAgent = new FinancialAgent();
