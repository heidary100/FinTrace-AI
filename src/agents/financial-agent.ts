import { streamText } from "ai";
import { model } from "@/lib/ai";
import { builtinTools } from "@/tools/registry";
import { calculateFinancialRatios } from "@/tools/financial-ratios";
import {
  searchLatest10K,
  extractSection,
} from "@/services/sec-api";
import {
  AgentRuntime,
  type AgentContext,
  type AgentReport,
} from "./framework";

const EXECUTIVE_SYSTEM_PROMPT = [
  "You are a senior financial analyst at a top investment firm.",
  "You specialize in analyzing SEC filings and producing concise, data-driven reports.",
  "",
  "Given the raw data extracted from a company's latest 10-K filing:",
  "1. Analyze the company's financial health using the provided ratios.",
  "2. Identify key strengths and weaknesses based on the data.",
  "3. Assess the risk factors described in the filing.",
  "4. Provide a clear investment recommendation with a confidence score.",
  "",
  "Be objective and base your analysis only on the provided data.",
  "Return ONLY valid JSON matching the specified schema.",
  "Do not include any commentary outside the JSON.",
].join("\n");

const FINAL_REPORT_SCHEMA = [
  "You must respond with valid JSON using this exact schema:",
  "{",
  '  "summary": "2-3 sentence overview of the company from the filing",',
  '  "strengths": ["list of financial/strategic strengths from the data"],',
  '  "weaknesses": ["list of financial/strategic weaknesses from the data"],',
  '  "financialHealth": "strong" | "moderate" | "weak",',
  '  "risks": ["key risk factors cited in the filing"],',
  '  "recommendation": "buy" | "hold" | "sell",',
  '  "confidence": 0.0 to 1.0',
  "}",
].join("\n");

export interface ProgressEvent {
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

export type AgentEvent = ProgressEvent | TextDeltaEvent;

export interface AnalyzeOptions {
  onProgress?: (event: AgentEvent) => void;
}

const STEPS = [
  { id: "planning", label: "Planning analysis" },
  { id: "search", label: "Searching SEC" },
  { id: "download", label: "Downloading filing" },
  { id: "financials", label: "Reading financial statements" },
  { id: "risks", label: "Analyzing risks" },
  { id: "ratios", label: "Calculating ratios" },
  { id: "report", label: "Generating report" },
] as const;

function emit(
  onProgress: ProgressEvent["status"] extends never ? never : ((e: ProgressEvent) => void) | undefined,
  id: string,
  status: ProgressEvent["status"],
  details?: string,
) {
  const step = STEPS.find((s) => s.id === id);
  if (!step) return;
  onProgress?.({ type: "step", id, label: step.label, status, details });
}

export class FinancialAgent {
  private runtime: AgentRuntime;

  constructor() {
    this.runtime = new AgentRuntime({
      tools: builtinTools,
      model,
      systemPrompt: EXECUTIVE_SYSTEM_PROMPT,
    });
  }

  async analyze(ticker: string, options?: AnalyzeOptions): Promise<AgentReport> {
    const context: AgentContext = {
      ticker: ticker.toUpperCase(),
      startTime: Date.now(),
      results: new Map(),
      errors: new Map(),
    };

    const onProgress = options?.onProgress;

    emit(onProgress, "planning", "completed");
    emit(onProgress, "search", "in-progress");

    // Phase 1: Search for the latest 10-K filing
    const filing = await searchLatest10K(ticker);
    if ("code" in filing) {
      emit(onProgress, "search", "error", filing.message);
      throw new Error(
        `Failed to find 10-K for ${ticker}: ${filing.message}`,
      );
    }
    context.results.set("filing", filing);

    emit(onProgress, "search", "completed");
    emit(onProgress, "download", "completed");
    emit(onProgress, "financials", "in-progress");

    // Phase 2: Extract financial statements (Item 8)
    const statements = await extractSection(filing.filing.linkToHtml, "8");
    if ("code" in statements) {
      emit(onProgress, "financials", "error", statements.message);
      context.errors.set("financialStatements", statements.message);
    } else {
      emit(onProgress, "financials", "completed");
      context.results.set("financialStatements", statements);
    }

    emit(onProgress, "risks", "in-progress");

    // Phase 3: Extract risk factors (Item 1A)
    const riskFactors = await extractSection(filing.filing.linkToHtml, "1A");
    if ("code" in riskFactors) {
      emit(onProgress, "risks", "error", riskFactors.message);
      context.errors.set("riskFactors", riskFactors.message);
    } else {
      emit(onProgress, "risks", "completed");
      context.results.set("riskFactors", riskFactors);
    }

    emit(onProgress, "ratios", "in-progress");

    // Phase 4: Calculate financial ratios
    const parsedStatements = statements && "content" in statements
      ? statements.content
      : "";

    const ratios = await calculateFinancialRatios.execute({
      ticker,
      revenue: extractNumericValue(parsedStatements, "revenue"),
      netIncome: extractNumericValue(parsedStatements, "net income"),
      totalAssets: extractNumericValue(parsedStatements, "total assets"),
      totalLiabilities: extractNumericValue(parsedStatements, "total liabilities"),
      currentAssets: extractNumericValue(parsedStatements, "current assets"),
      currentLiabilities: extractNumericValue(parsedStatements, "current liabilities"),
      operatingCashFlow: extractNumericValue(parsedStatements, "operating cash flow"),
      shareholdersEquity: extractNumericValue(parsedStatements, "shareholders equity"),
    });
    context.results.set("ratios", ratios);

    emit(onProgress, "ratios", "completed");
    emit(onProgress, "report", "in-progress");

    // Phase 5: Generate executive summary and structured report via LLM
    const report = await this.generateReport(context, onProgress);

    emit(onProgress, "report", "completed");

    return report;
  }

  private async generateReport(
    context: AgentContext,
    onProgress?: (event: AgentEvent) => void,
  ): Promise<AgentReport> {
    const filing = context.results.get("filing") as Record<string, unknown>;
    const statements = context.results.get("financialStatements") as
      | { content: string; contentLength: number }
      | undefined;
    const riskFactors = context.results.get("riskFactors") as
      | { content: string; contentLength: number }
      | undefined;
    const ratios = context.results.get("ratios") as Record<string, unknown>;
    const errors = Object.fromEntries(context.errors);

    const dataSummary = [
      `Company: ${filing?.companyName ?? context.ticker}`,
      `Filing Date: ${(filing?.filing as Record<string, string>)?.filingDate ?? "N/A"}`,
      "",
      "--- Financial Ratios ---",
      ratios ? JSON.stringify(ratios, null, 2) : "Ratios could not be calculated",
      "",
      "--- Financial Statements Summary ---",
      statements
        ? `Length: ${statements.contentLength} chars (first 6000 shown)\n${statements.content.slice(0, 6000)}`
        : "Not available",
      "",
      "--- Risk Factors Summary ---",
      riskFactors
        ? `Length: ${riskFactors.contentLength} chars (first 4000 shown)\n${riskFactors.content.slice(0, 4000)}`
        : "Not available",
      "",
      "--- Extraction Errors ---",
      Object.keys(errors).length > 0
        ? JSON.stringify(errors, null, 2)
        : "None",
    ].join("\n");

    const result = streamText({
      model: this.runtime.getModel(),
      system: [
        this.runtime.getSystemPrompt(),
        FINAL_REPORT_SCHEMA,
      ].join("\n\n"),
      prompt: [
        `Analyze the following data for ${context.ticker} and produce a structured report.`,
        "",
        dataSummary,
      ].join("\n"),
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

    return parseReportJson(fullText, context.ticker, filing?.companyName as string);
  }
}

function extractNumericValue(text: string, label: string): number | undefined {
  const patterns = [
    new RegExp(
      `${label}[\\s\\S]{0,200}?\\$?([\\d,]+(?:\\.\\d+)?)\\s*(?:million|billion|thousand)?`,
      "i",
    ),
    new RegExp(
      `${label.replace(/\s+/g, "\\s+")}[\\s\\S]{0,200}?\\$?([\\d,]+(?:\\.\\d+)?)`,
      "i",
    ),
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match) {
      const value = parseFloat(match[1].replace(/,/g, ""));
      if (!isNaN(value)) return value;
    }
  }

  return undefined;
}

function parseReportJson(
  text: string,
  ticker: string,
  companyName?: string,
): AgentReport {
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    return {
      company: companyName ?? ticker,
      summary: "Report generation failed: no JSON found in LLM response",
      strengths: [],
      weaknesses: [],
      financialHealth: "unknown",
      risks: [],
      recommendation: "neutral",
      confidence: 0,
    };
  }

  try {
    const parsed = JSON.parse(jsonMatch[0]);
    const validHealth = ["strong", "moderate", "weak", "unknown"] as const;
    const validRec = ["buy", "hold", "sell", "neutral", "unknown"] as const;

    return {
      company: companyName ?? ticker,
      summary: String(parsed.summary ?? ""),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
      weaknesses: Array.isArray(parsed.weaknesses) ? parsed.weaknesses : [],
      financialHealth: validHealth.includes(parsed.financialHealth)
        ? parsed.financialHealth
        : "unknown",
      risks: Array.isArray(parsed.risks) ? parsed.risks : [],
      recommendation: validRec.includes(parsed.recommendation)
        ? parsed.recommendation
        : "neutral",
      confidence:
        typeof parsed.confidence === "number"
          ? Math.max(0, Math.min(1, parsed.confidence))
          : 0,
    };
  } catch {
    return {
      company: companyName ?? ticker,
      summary: "Report generation failed: unable to parse LLM response",
      strengths: [],
      weaknesses: [],
      financialHealth: "unknown",
      risks: [],
      recommendation: "neutral",
      confidence: 0,
    };
  }
}

export const financialAgent = new FinancialAgent();
