import { streamText, isStepCount } from "ai";
import { model } from "@/lib/ai";
import { agentTools } from "@/tools/ai-tools";
import type { AgentReport, Insight, Evidence } from "./framework";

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

export interface SectionEvent {
  type: "section";
  section: string;
  data: unknown;
}

export interface ToolInvocationEvent {
  type: "tool-invocation";
  toolName: string;
  label: string;
  input: unknown;
  output: unknown;
  durationMs: number;
  status: "completed" | "error";
}

export type AgentEvent = StepEvent | TextDeltaEvent | SectionEvent | ToolInvocationEvent;

export interface AnalyzeOptions {
  onProgress?: (event: AgentEvent) => void;
}

// ─── Tool step labels ─────────────────────────────────────────────

const TOOL_LABELS: Record<string, string> = {
  searchLatest10K: "Search SEC for latest 10-K filing",
  getLatest10Q: "Search SEC for latest 10-Q filing",
  extractFinancialData: "Fetch structured XBRL financial data",
  calculateFinancialRatios: "Calculate financial ratios",
  calculateGrowthMetrics: "Calculate growth metrics",
};

// ─── System prompt ────────────────────────────────────────────────

const AGENT_SYSTEM_PROMPT = [
  "You are a CFA charterholder and senior equity research analyst with 15 years of experience covering public companies.",
  "",
  "CORE PRINCIPLES:",
  "- Never invent, estimate, or hallucinate financial data. If a figure is not in the structured data, state it is unavailable.",
  "- Always prefer structured SEC XBRL data (company facts API) over assumptions, news, or general knowledge.",
  "- Explicitly state uncertainty when data is incomplete, outdated, or ambiguous.",
  "- Every conclusion must reference the specific tool output that supports it.",
  "- Use professional investment language: margin expansion, capital allocation, free cash flow yield, etc.",
  "- Keep executive summaries concise — 3 sentences maximum.",
  "",
  "PIPELINE: SEC API → STRUCTURED JSON → LLM REASONING",
  "The system retrieves structured financial data directly from the SEC EDGAR XBRL",
  "company facts API. No PDF or HTML document parsing is involved. All financial",
  "figures arrive as typed numeric arrays aligned by fiscal year.",
  "",
  "TOOLS AVAILABLE:",
  "- searchLatest10K(ticker): Find latest annual report (10-K) filing metadata",
  "- getLatest10Q(ticker): Find latest quarterly report (10-Q) filing metadata",
  "- extractFinancialData(ticker): Fetch structured XBRL financials (revenue[], netIncome[], assets[], liabilities[], cashFlow[]) aligned by fiscal year from SEC company facts API",
  "- calculateFinancialRatios(ticker, revenue?, netIncome?, totalAssets?, totalLiabilities?, currentAssets?, currentLiabilities?, operatingCashFlow?, shareholdersEquity?): Compute profitability, liquidity, leverage, efficiency ratios",
  "- calculateGrowthMetrics(ticker, periods[]): Compute YoY growth, CAGR, average growth rates",
  "",
  "WORKFLOW:",
  "1. Call searchLatest10K to get filing metadata and confirm the company filing status.",
  "2. Call extractFinancialData to retrieve structured financial figures (revenue, net income, assets, liabilities, cash flow) as numeric arrays.",
  "3. Use the returned arrays to populate calculateFinancialRatios and calculateGrowthMetrics.",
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
  "OUTPUT ONE SECTION PER LINE as separate JSON objects. Each line MUST be valid JSON. Order:",
  "",
  '{"section":"companySnapshot","content":"What the company does, industry, market position"}',
  '{"section":"executiveSummary","content":"2-3 sentence overview"}',
  '{"section":"businessOverview","conclusion":"What the company does based on Item 1","evidence":[{"source":"10-K Item 1","data":"...","calculation":"..."}]}',
  '{"section":"revenueAnalysis","conclusion":"Revenue trend","evidence":[{"source":"10-K Item 8","data":"...","calculation":"..."}]}',
  '{"section":"profitability","conclusion":"Margin assessment","evidence":[{"source":"ratios tool","data":"...","calculation":"..."}]}',
  '{"section":"liquidity","conclusion":"Short-term obligations","evidence":[{"source":"ratios tool","data":"...","calculation":"..."}]}',
  '{"section":"debtAnalysis","conclusion":"Leverage assessment","evidence":[{"source":"ratios tool","data":"...","calculation":"..."}]}',
  '{"section":"growth","conclusion":"Growth trajectory","evidence":[{"source":"growth tool","data":"...","calculation":"..."}]}',
  '{"section":"riskFactors","items":["risk 1","risk 2"]}',
  '{"section":"keyRatios","ratios":{"netProfitMargin":{"value":"15.3%","interpretation":"Above average"}}}',
  '{"section":"strengths","items":[{"conclusion":"Strength","evidence":[...]}]}',
  '{"section":"weaknesses","items":[{"conclusion":"Weakness","evidence":[...]}]}',
  '{"section":"recommendation","verdict":"buy","rationale":"..."}',
  '{"section":"confidenceScore","score":0.85,"reasoning":"..."}',
  '{"section":"done"}',
  "",
  "The last line must be {\"section\":\"done\"}. Do NOT output anything after that.",
  "Do NOT output markdown, explanations, or any text between lines. Each line is pure JSON.",
].join("\n");

// ─── Agent ─────────────────────────────────────────────────────────

export class FinancialAgent {
  async analyze(ticker: string, options?: AnalyzeOptions): Promise<AgentReport> {
    const onProgress = options?.onProgress;
    const companyName = ticker.toUpperCase();

    onProgress?.({ type: "step", id: "planning", label: "Analysing request", status: "completed" });

    const collected: Record<string, unknown> = {};

    let stepStartTime = Date.now();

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

        const now = Date.now();
        const duration = now - stepStartTime;
        stepStartTime = now;

        const label = TOOL_LABELS[toolCall.toolName] ?? toolCall.toolName;
        const toolResult = step.toolResults?.[0];
        const error = (toolResult as Record<string, unknown> | undefined)?.error as string | undefined;

        onProgress?.({ type: "step", id: toolCall.toolName, label, status: "completed" });
        onProgress?.({
          type: "tool-invocation",
          toolName: toolCall.toolName,
          label,
          input: toolCall.input,
          output: error ? { error } : (toolResult?.output ?? null),
          durationMs: duration,
          status: error ? "error" : "completed",
        });
      },
    });

    let fullText = "";
    let done = false;

    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        fullText += part.text;
        onProgress?.({ type: "text-delta", text: part.text });

        // Parse complete lines as section events
        const lines = fullText.split("\n");
        // Keep the last (potentially incomplete) line in the buffer
        fullText = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const obj = JSON.parse(trimmed);
            if (obj.section === "done") {
              done = true;
              return parseCollectedReport(collected, companyName);
            }
            onProgress?.({ type: "section", section: obj.section, data: obj });
            applySectionToReport(collected, obj);
          } catch {
            // incomplete JSON — wait for more text
          }
        }
      }
    }

    if (!done) {
      return parseCollectedReport(collected, companyName);
    }

    return parseCollectedReport(collected, companyName);
  }
}

// ─── Helpers ───────────────────────────────────────────────────────

function applySectionToReport(collected: Record<string, unknown>, obj: Record<string, unknown>): void {
  const { section, ...data } = obj;

  switch (section) {
    case "companySnapshot":
    case "executiveSummary":
      collected[section] = String(data.content ?? "");
      break;

    case "businessOverview":
    case "revenueAnalysis":
    case "profitability":
    case "liquidity":
    case "debtAnalysis":
    case "growth":
      collected[section] = {
        conclusion: String(data.conclusion ?? ""),
        evidence: Array.isArray(data.evidence) ? data.evidence : [],
      };
      break;

    case "riskFactors":
      collected.riskFactors = Array.isArray(data.items) ? data.items : [];
      break;

    case "keyRatios":
      collected.keyRatios = typeof data.ratios === "object" && data.ratios !== null ? data.ratios : {};
      break;

    case "strengths":
      collected.strengths = Array.isArray(data.items)
        ? (data.items as Record<string, unknown>[]).map((s) => ({
            conclusion: String(s.conclusion ?? ""),
            evidence: Array.isArray(s.evidence) ? s.evidence : [],
          }))
        : [];
      break;

    case "weaknesses":
      collected.weaknesses = Array.isArray(data.items)
        ? (data.items as Record<string, unknown>[]).map((w) => ({
            conclusion: String(w.conclusion ?? ""),
            evidence: Array.isArray(w.evidence) ? w.evidence : [],
          }))
        : [];
      break;

    case "recommendation":
      collected.recommendation = {
        verdict: ["strong-buy", "buy", "hold", "sell", "strong-sell"].includes(data.verdict as string)
          ? (data.verdict as AgentReport["recommendation"]["verdict"])
          : "hold",
        rationale: String(data.rationale ?? ""),
      };
      break;

    case "confidenceScore":
      collected.confidenceScore = {
        score: typeof data.score === "number" ? Math.max(0, Math.min(1, data.score)) : 0,
        reasoning: String(data.reasoning ?? ""),
      };
      break;
  }
}

function parseCollectedReport(collected: Record<string, unknown>, fallbackTicker: string): AgentReport {
  const emptyInsight = { conclusion: "Not available — the model did not produce this section.", evidence: [] as Evidence[] };

  return {
    company: (collected.companySnapshot as string) ?? fallbackTicker,
    ticker: fallbackTicker,
    filingDate: "Unknown",

    companySnapshot: (collected.companySnapshot as string) ?? "Not provided.",
    executiveSummary: (collected.executiveSummary as string) ?? "Not provided.",

    businessOverview: (collected.businessOverview as Insight) ?? emptyInsight,
    revenueAnalysis: (collected.revenueAnalysis as Insight) ?? emptyInsight,
    profitability: (collected.profitability as Insight) ?? emptyInsight,
    liquidity: (collected.liquidity as Insight) ?? emptyInsight,
    debtAnalysis: (collected.debtAnalysis as Insight) ?? emptyInsight,
    growth: (collected.growth as Insight) ?? emptyInsight,

    riskFactors: (collected.riskFactors as string[]) ?? [],

    keyRatios: (collected.keyRatios as Record<string, { value: string; interpretation: string }>) ?? {},

    strengths: (collected.strengths as Insight[]) ?? [],
    weaknesses: (collected.weaknesses as Insight[]) ?? [],

    recommendation: (collected.recommendation as AgentReport["recommendation"]) ?? { verdict: "hold", rationale: "Unable to determine." },

    confidenceScore: (collected.confidenceScore as AgentReport["confidenceScore"]) ?? { score: 0, reasoning: "No data collected." },
  };
}

export const financialAgent = new FinancialAgent();
