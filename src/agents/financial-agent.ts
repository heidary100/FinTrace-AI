import { generateText, streamText } from "ai";
import { model } from "@/lib/ai";
import { calculateFinancialRatios } from "@/tools/financial-ratios";
import { searchLatest10K, extractSection } from "@/services/sec-api";
import { type AgentContext, type AgentReport } from "./framework";

// ─── Event types ──────────────────────────────────────────────────

export interface StepEvent {
  type: "step";
  id: string;
  label: string;
  status: "in-progress" | "completed" | "error";
  details?: string;
}

export interface PlanEvent {
  type: "plan";
  steps: { id: string; label: string }[];
}

export interface TextDeltaEvent {
  type: "text-delta";
  text: string;
}

export type AgentEvent = StepEvent | PlanEvent | TextDeltaEvent;

export interface AnalyzeOptions {
  onProgress?: (event: AgentEvent) => void;
}

// ─── Plan step types ───────────────────────────────────────────────

type PlanAction =
  | "search_filing"
  | "extract_financials"
  | "extract_risks"
  | "extract_mda"
  | "calculate_ratios"
  | "evaluate_health";

interface PlanStep {
  id: string;
  label: string;
  action: PlanAction;
}

interface PlanResult {
  steps: PlanStep[];
}

// ─── Prompts ───────────────────────────────────────────────────────

const PLAN_PROMPT = [
  "You are a senior financial analyst planning a company analysis.",
  "Given a stock ticker, create a step-by-step plan to analyze its latest SEC filings.",
  "Available actions:",
  "- search_filing: Find the latest 10-K filing",
  "- extract_financials: Extract financial statements (Item 8)",
  "- extract_risks: Extract risk factors (Item 1A)",
  "- extract_mda: Extract management discussion (Item 7)",
  "- calculate_ratios: Compute financial ratios from statements",
  "- evaluate_health: Assess the company's financial health",
  "",
  "Return ONLY valid JSON with this schema:",
  '{ "steps": [',
  '  { "id": "step_1", "label": "human-readable step name", "action": "action_name" }',
  "] }",
  "",
  "Always include search_filing as the first step. Every action must be one from the list above.",
].join("\n");

const EVALUATE_PROMPT = [
  "You are a senior financial analyst at a top investment firm.",
  "Given raw data from a company's latest 10-K, produce a structured report.",
  "Be objective and base your analysis only on the provided data.",
  "Return ONLY valid JSON matching the schema.",
  "Do not include any commentary outside the JSON.",
].join("\n");

const FINAL_REPORT_SCHEMA = [
  "Response schema:",
  "{",
  '  "summary": "2-3 sentence overview",',
  '  "strengths": ["...", "..."],',
  '  "weaknesses": ["...", "..."],',
  '  "financialHealth": "strong" | "moderate" | "weak",',
  '  "risks": ["...", "..."],',
  '  "recommendation": "buy" | "hold" | "sell",',
  '  "confidence": 0.0 to 1.0',
  "}",
].join("\n");

// ─── Agent ─────────────────────────────────────────────────────────

export class FinancialAgent {
  async analyze(ticker: string, options?: AnalyzeOptions): Promise<AgentReport> {
    const ctx: AgentContext = {
      ticker: ticker.toUpperCase(),
      startTime: Date.now(),
      results: new Map(),
      errors: new Map(),
    };

    const onProgress = options?.onProgress;

    // Step 1: Generate the plan
    const plan = await this.generatePlan(ticker);

    // Emit the full plan so the UI can display all planned steps
    onProgress?.({
      type: "plan",
      steps: plan.steps.map((s) => ({ id: s.id, label: s.label })),
    });

    // Step 2+: Execute each planned step
    for (const step of plan.steps) {
      onProgress?.({ type: "step", id: step.id, label: step.label, status: "in-progress" });

      try {
        await this.executeStep(step, ctx, ticker);
        onProgress?.({ type: "step", id: step.id, label: step.label, status: "completed" });
      } catch (error) {
        const msg = error instanceof Error ? error.message : "Step failed";
        ctx.errors.set(step.id, msg);
        onProgress?.({ type: "step", id: step.id, label: step.label, status: "error", details: msg });
      }
    }

    // Final step: generate the structured report
    onProgress?.({ type: "step", id: "report", label: "Generating report", status: "in-progress" });

    const report = await this.generateReport(ctx, onProgress);

    onProgress?.({ type: "step", id: "report", label: "Generating report", status: "completed" });

    return report;
  }

  // ── Plan generation ──────────────────────────────────────────────

  private async generatePlan(ticker: string): Promise<PlanResult> {
    const { text } = await generateText({
      model,
      system: PLAN_PROMPT,
      prompt: `Create an analysis plan for ${ticker}.`,
      temperature: 0.3,
      maxRetries: 1,
    });

    const json = text.match(/\{[\s\S]*\}/);
    if (!json) {
      return { steps: [{ id: "step_1", label: `Find latest SEC filing for ${ticker}`, action: "search_filing" }] };
    }

    try {
      const parsed = JSON.parse(json[0]);
      if (Array.isArray(parsed.steps) && parsed.steps.length > 0) {
        return { steps: parsed.steps };
      }
    } catch {
      // fallback below
    }

    return { steps: [{ id: "step_1", label: `Find latest SEC filing for ${ticker}`, action: "search_filing" }] };
  }

  // ── Step execution ───────────────────────────────────────────────

  private async executeStep(step: PlanStep, ctx: AgentContext, ticker: string): Promise<void> {
    switch (step.action) {
      case "search_filing": {
        const filing = await searchLatest10K(ticker);
        if ("code" in filing) throw new Error(filing.message);
        ctx.results.set("filing", filing);
        break;
      }

      case "extract_financials": {
        const filing = ctx.results.get("filing") as { filing: { linkToHtml: string } } | undefined;
        const result = await extractSection(filing?.filing?.linkToHtml ?? ticker, "8");
        if ("code" in result) throw new Error(result.message);
        ctx.results.set("financialStatements", result);
        break;
      }

      case "extract_risks": {
        const filing = ctx.results.get("filing") as { filing: { linkToHtml: string } } | undefined;
        const result = await extractSection(filing?.filing?.linkToHtml ?? ticker, "1A");
        if ("code" in result) throw new Error(result.message);
        ctx.results.set("riskFactors", result);
        break;
      }

      case "extract_mda": {
        const filing = ctx.results.get("filing") as { filing: { linkToHtml: string } } | undefined;
        const result = await extractSection(filing?.filing?.linkToHtml ?? ticker, "7");
        if ("code" in result) throw new Error(result.message);
        ctx.results.set("managementDiscussion", result);
        break;
      }

      case "calculate_ratios": {
        const statements = ctx.results.get("financialStatements") as { content: string } | undefined;
        const content = statements?.content ?? "";
        const ratios = await calculateFinancialRatios.execute({
          ticker,
          revenue: extractNumericValue(content, "revenue"),
          netIncome: extractNumericValue(content, "net income"),
          totalAssets: extractNumericValue(content, "total assets"),
          totalLiabilities: extractNumericValue(content, "total liabilities"),
          currentAssets: extractNumericValue(content, "current assets"),
          currentLiabilities: extractNumericValue(content, "current liabilities"),
          operatingCashFlow: extractNumericValue(content, "operating cash flow"),
          shareholdersEquity: extractNumericValue(content, "shareholders equity"),
        });
        ctx.results.set("ratios", ratios);
        break;
      }

      case "evaluate_health": {
        // Data collected; will be synthesised in generateReport
        break;
      }
    }
  }

  // ── Report generation ────────────────────────────────────────────

  private async generateReport(
    ctx: AgentContext,
    onProgress?: (event: AgentEvent) => void,
  ): Promise<AgentReport> {
    const filing = ctx.results.get("filing") as Record<string, unknown> | undefined;
    const statements = ctx.results.get("financialStatements") as { content: string; contentLength: number } | undefined;
    const riskFactors = ctx.results.get("riskFactors") as { content: string; contentLength: number } | undefined;
    const mda = ctx.results.get("managementDiscussion") as { content: string; contentLength: number } | undefined;
    const ratios = ctx.results.get("ratios") as Record<string, unknown> | undefined;
    const errors = Object.fromEntries(ctx.errors);

    const cName = (filing as Record<string, unknown>)?.companyName as string | undefined;
    const fDate = ((filing as Record<string, unknown>)?.filing as Record<string, string>)?.filingDate;

    const dataSummary = [
      `Company: ${cName ?? ctx.ticker}`,
      `Filing Date: ${fDate ?? "N/A"}`,
      "",
      "--- Financial Ratios ---",
      ratios ? JSON.stringify(ratios, null, 2) : "Ratios could not be calculated",
      "",
      "--- Financial Statements ---",
      statements ? `${statements.content.slice(0, 6000)}` : "Not available",
      "",
      "--- Risk Factors ---",
      riskFactors ? `${riskFactors.content.slice(0, 4000)}` : "Not available",
      "",
      "--- Management Discussion ---",
      mda ? `${mda.content.slice(0, 4000)}` : "Not available",
      "",
      "--- Extraction Errors ---",
      Object.keys(errors).length ? JSON.stringify(errors, null, 2) : "None",
    ].join("\n");

    const result = streamText({
      model,
      system: [EVALUATE_PROMPT, FINAL_REPORT_SCHEMA].join("\n\n"),
      prompt: [`Analyse the following data for ${ctx.ticker}:`, "", dataSummary].join("\n"),
      temperature: 0.3,
      maxRetries: 1,
    });

    let fullText = "";
    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        fullText += part.text;
        onProgress?.({ type: "text-delta", text: part.text });
      }
    }

    return parseReportJson(fullText, ctx.ticker, cName);
  }
}

// ─── Helpers ───────────────────────────────────────────────────────

function extractNumericValue(text: string, label: string): number | undefined {
  const patterns = [
    new RegExp(`${label}[\\s\\S]{0,200}?\\$?([\\d,]+(?:\\.\\d+)?)\\s*(?:million|billion|thousand)?`, "i"),
    new RegExp(`${label.replace(/\s+/g, "\\s+")}[\\s\\S]{0,200}?\\$?([\\d,]+(?:\\.\\d+)?)`, "i"),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const v = parseFloat(match[1].replace(/,/g, ""));
      if (!isNaN(v)) return v;
    }
  }
  return undefined;
}

function parseReportJson(text: string, ticker: string, companyName?: string): AgentReport {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return { company: companyName ?? ticker, summary: "Failed to parse report", strengths: [], weaknesses: [], financialHealth: "unknown", risks: [], recommendation: "neutral", confidence: 0 };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const healths = ["strong", "moderate", "weak", "unknown"] as const;
    const recs = ["buy", "hold", "sell", "neutral", "unknown"] as const;

    return {
      company: companyName ?? ticker,
      summary: String(parsed.summary ?? ""),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      financialHealth: healths.includes(parsed.financialHealth) ? parsed.financialHealth : "unknown",
      risks: Array.isArray(parsed.risks) ? parsed.risks : [],
      recommendation: recs.includes(parsed.recommendation) ? parsed.recommendation : "neutral",
      confidence: typeof parsed.confidence === "number" ? Math.max(0, Math.min(1, parsed.confidence)) : 0,
    };
  } catch {
    return { company: companyName ?? ticker, summary: "Failed to parse report", strengths: [], weaknesses: [], financialHealth: "unknown", risks: [], recommendation: "neutral", confidence: 0 };
  }
}

export const financialAgent = new FinancialAgent();
