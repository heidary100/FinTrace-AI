import { streamText } from "ai";
import { model } from "@/lib/ai";
import { extractFinancials } from "@/services/sec-financials.service";
import type { NormalizedFinancials } from "@/services/sec-financials.service";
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

// ─── Helpers ───────────────────────────────────────────────────────

function last<T>(arr: T[]): T | undefined {
  return arr[arr.length - 1];
}

function safePct(a: number | null | undefined, b: number | null | undefined): number | null {
  if (a == null || b == null || b === 0) return null;
  return Math.round((a / b) * 10000) / 100;
}

function safeGrowth(current: number | null | undefined, prior: number | null | undefined): number | null {
  if (current == null || prior == null || prior === 0) return null;
  return Math.round(((current - prior) / Math.abs(prior)) * 10000) / 100;
}

function safeCagr(end: number, start: number, years: number): number | null {
  if (start <= 0 || years <= 0) return null;
  return Math.round((Math.pow(end / start, 1 / years) - 1) * 10000) / 100;
}

// ─── Ratio computation from XBRL data ──────────────────────────────

interface ComputedRatios {
  netProfitMargin: number | null;
  returnOnAssets: number | null;
  returnOnEquity: number | null;
  debtToEquity: number | null;
  assetTurnover: number | null;
  operatingCashFlowRatio: number | null;
}

function computeRatios(
  revenue: number | undefined,
  netIncome: number | undefined,
  assets: number | undefined,
  liabilities: number | undefined,
  cashFlow: number | undefined,
): ComputedRatios {
  const equity = assets != null && liabilities != null ? assets - liabilities : null;
  return {
    netProfitMargin: safePct(netIncome, revenue),
    returnOnAssets: safePct(netIncome, assets),
    returnOnEquity: safePct(netIncome, equity),
    debtToEquity: safePct(liabilities, equity),
    assetTurnover: safePct(revenue, assets),
    operatingCashFlowRatio: safePct(cashFlow, liabilities),
  };
}

// ─── Growth computation ────────────────────────────────────────────

interface GrowthMetrics {
  revenueYoY: (number | null)[];
  netIncomeYoY: (number | null)[];
  revenueCagr: number | null;
  netIncomeCagr: number | null;
  assetCagr: number | null;
}

function computeGrowth(arr: number[]): (number | null)[] {
  const result: (number | null)[] = [null];
  for (let i = 1; i < arr.length; i++) {
    result.push(safeGrowth(arr[i], arr[i - 1]));
  }
  return result;
}

function computeAllGrowth(
  revenue: number[],
  netIncome: number[],
  assets: number[],
): GrowthMetrics {
  const years = revenue.length - 1;
  return {
    revenueYoY: computeGrowth(revenue),
    netIncomeYoY: computeGrowth(netIncome),
    revenueCagr: years > 0 && revenue[0] != null && last(revenue) != null
      ? safeCagr(last(revenue)!, revenue[0], years) : null,
    netIncomeCagr: years > 0 && netIncome[0] != null && last(netIncome) != null
      ? safeCagr(last(netIncome)!, netIncome[0], years) : null,
    assetCagr: years > 0 && assets[0] != null && last(assets) != null
      ? safeCagr(last(assets)!, assets[0], years) : null,
  };
}

// ─── Anomaly detection ─────────────────────────────────────────────

interface AnomalySignal {
  type: string;
  severity: "low" | "medium" | "high";
  message: string;
  metric: string;
  values: (number | null)[];
}

function detectAnomalies(
  revenue: number[],
  netIncome: number[],
  assets: number[],
  liabilities: number[],
  cashFlow: number[],
): AnomalySignal[] {
  const signals: AnomalySignal[] = [];

  // Revenue decline
  for (let i = 1; i < revenue.length; i++) {
    const growth = safeGrowth(revenue[i], revenue[i - 1]);
    if (growth != null && growth < -5) {
      signals.push({
        type: "revenue_decline",
        severity: growth < -15 ? "high" : "medium",
        message: `Revenue declined ${Math.abs(growth)}% in period ${i}`,
        metric: "revenue",
        values: [revenue[i - 1], revenue[i]],
      });
    }
  }

  // Margin compression: net income growing slower than revenue
  for (let i = 0; i < revenue.length; i++) {
    const margin = safePct(netIncome[i], revenue[i]);
    if (margin != null && i > 0) {
      const prevMargin = safePct(netIncome[i - 1], revenue[i - 1]);
      if (prevMargin != null && margin < prevMargin - 3) {
        signals.push({
          type: "margin_compression",
          severity: margin < prevMargin - 10 ? "high" : "medium",
          message: `Net margin compressed from ${prevMargin}% to ${margin}%`,
          metric: "netProfitMargin",
          values: [prevMargin, margin],
        });
      }
    }
  }

  // Rising leverage
  for (let i = 0; i < assets.length; i++) {
    const equity = assets[i] - liabilities[i];
    const dte = equity > 0 ? safePct(liabilities[i], equity) : null;
    if (dte != null && i > 0) {
      const prevAssets = assets[i - 1];
      const prevLiabilities = liabilities[i - 1];
      const prevEquity = prevAssets - prevLiabilities;
      const prevDte = prevEquity > 0 ? safePct(prevLiabilities, prevEquity) : null;
      if (prevDte != null && dte > prevDte * 1.3 && dte > 100) {
        signals.push({
          type: "rising_leverage",
          severity: dte > 300 ? "high" : "medium",
          message: `Debt-to-equity rose from ${prevDte}% to ${dte}%`,
          metric: "debtToEquity",
          values: [prevDte, dte],
        });
      }
    }
  }

  // Cash flow deterioration
  for (let i = 0; i < cashFlow.length; i++) {
    if (cashFlow[i] < 0) {
      signals.push({
        type: "negative_operating_cash_flow",
        severity: "high",
        message: `Operating cash flow was negative (${cashFlow[i]}) in period ${i}`,
        metric: "operatingCashFlow",
        values: [cashFlow[i]],
      });
    }
  }

  // Asset efficiency: assets growing faster than revenue
  for (let i = 1; i < assets.length; i++) {
    if (i < revenue.length) {
      const assetGrowth = safeGrowth(assets[i], assets[i - 1]);
      const revGrowth = safeGrowth(revenue[i], revenue[i - 1]);
      if (assetGrowth != null && revGrowth != null && assetGrowth > revGrowth + 10) {
        signals.push({
          type: "asset_efficiency_decline",
          severity: "medium",
          message: `Assets grew ${assetGrowth}% vs revenue ${revGrowth}%`,
          metric: "assetTurnover",
          values: [assetGrowth, revGrowth],
        });
      }
    }
  }

  return signals;
}

// ─── System prompt ────────────────────────────────────────────────

const SYSTEM_PROMPT = [
  "You are a CFA charterholder and senior equity research analyst.",
  "",
  "CORE PRINCIPLES:",
  "- Never invent or hallucinate financial data. Every figure must come from the structured data below.",
  "- All financial figures MUST reference the exact metric name and fiscal period (e.g. 'Revenue FY2024: $120B').",
  "- If a specific SEC field is unavailable, state explicitly which field was missing and why.",
  "- Use professional investment language: margin expansion, capital allocation, free cash flow yield, leverage profile.",
  "- Keep executive summaries concise — 3 sentences maximum.",
  "",
  "PIPELINE: SEC XBRL API \u2192 STRUCTURED JSON \u2192 LLM REASONING",
  "All data was retrieved from the SEC EDGAR company facts API as typed numeric arrays.",
  "We attempted to extract each financial concept using multiple equivalent XBRL tags (e.g. for Revenue: Revenues, SalesRevenueNet, TotalRevenues, etc.)",
  "and fell back to quarterly data when annual was unavailable, computing equity from assets-liabilities when needed.",
  "",
  "MANDATORY: You MUST produce ALL 15 sections. Never skip a section.",
  "If data for a specific metric is unavailable, explain exactly which SEC XBRL field",
  "was not found and what the data looks like. A best-effort analysis with caveats",
  "is ALWAYS preferred over omitting a section or producing empty output.",
  "",
  "EVIDENCE REQUIREMENT: Every conclusion must include at least one supporting evidence object in the 'evidence' array. If no SEC data supports the claim, include an evidence object explaining WHY the data is unavailable (e.g. 'Concept not reported in latest filing', 'Filed under non-standard XBRL tag'). Never leave evidence empty — always explain what was found or not found.",
  "",
  "OUTPUT ONE SECTION PER LINE as separate JSON objects. Each line MUST be valid JSON. Order:",
  "",
  "EVIDENCE CITATION FIELDS: Include these optional fields in every evidence object to enable SEC citation links: filingType (10-K/10-Q), filingDate (YYYY-MM-DD), concept (XBRL tag name like Revenues, NetIncomeLoss, TotalAssets), fiscalPeriod (e.g. FY2024), value (raw or formatted), confidence (0-1).",
  "",
  '{"section":"companySnapshot","content":"What the company does, industry, market position"}',
  '{"section":"executiveSummary","content":"2-3 sentence overview"}',
  '{"section":"businessOverview","conclusion":"Business description","evidence":[{"source":"SEC XBRL company facts","data":"Entity name","calculation":"N/A","filingType":"10-K","filingDate":"2024-02-15","concept":"EntityName","fiscalPeriod":"FY2024","value":"Apple Inc."}]}',
  '{"section":"revenueAnalysis","conclusion":"Revenue trend","evidence":[{"source":"SEC XBRL Revenue","data":"Revenue by year","calculation":"YoY growth %","filingType":"10-K","filingDate":"2024-02-15","concept":"Revenues","fiscalPeriod":"FY2024","value":"$391,000,000,000","confidence":0.95}]}',
  '{"section":"profitability","conclusion":"Margin analysis","evidence":[{"source":"SEC XBRL NetIncomeLoss, Assets","data":"Margin ratios","calculation":"netIncome/revenue, netIncome/assets","filingType":"10-K","filingDate":"2024-02-15","concept":"NetIncomeLoss","fiscalPeriod":"FY2024","value":"$97,000,000,000","confidence":0.95}]}',
  '{"section":"liquidity","conclusion":"Cash flow assessment","evidence":[{"source":"SEC XBRL operating cash flow, liabilities","data":"Cash flow ratio","calculation":"operatingCashFlow/liabilities","filingType":"10-K","filingDate":"2024-02-15","concept":"NetCashProvidedByOperatingActivities","fiscalPeriod":"FY2024","value":"$110,000,000,000"}]}',
  '{"section":"debtAnalysis","conclusion":"Leverage assessment","evidence":[{"source":"SEC XBRL Assets, Liabilities","data":"Debt-to-equity ratio","calculation":"liabilities/(assets-liabilities)","filingType":"10-K","filingDate":"2024-02-15","concept":"TotalLiabilities","fiscalPeriod":"FY2024","value":"$302,000,000,000"}]}',
  '{"section":"growth","conclusion":"Growth trajectory","evidence":[{"source":"SEC XBRL Revenue, NetIncomeLoss","data":"CAGR and YoY","calculation":"(end/start)^(1/years)-1","filingType":"10-K","filingDate":"2024-02-15","concept":"Revenues","fiscalPeriod":"FY2021-FY2024","value":"$365B to $391B"}]}',
  '{"section":"riskFactors","items":["Risk identified from data"]}',
  '{"section":"keyRatios","ratios":{"netProfitMargin":{"value":"15.3%","interpretation":"Above average"}}}',
  '{"section":"strengths","items":[{"conclusion":"Strong revenue growth","evidence":[{"source":"SEC XBRL Revenue","data":"Revenue CAGR","calculation":"(end/start)^(1/years)-1","filingType":"10-K","filingDate":"2024-02-15","concept":"Revenues","fiscalPeriod":"FY2024","value":"15%"}]}]}',
  '{"section":"weaknesses","items":[{"conclusion":"Rising debt levels","evidence":[{"source":"SEC XBRL TotalLiabilities","data":"Debt-to-equity ratio","calculation":"liabilities/equity","filingType":"10-K","filingDate":"2024-02-15","concept":"TotalLiabilities","fiscalPeriod":"FY2024","value":"$302B"}]}]}',
  '{"section":"recommendation","verdict":"buy","rationale":"Evidence-based rationale"}',
  '{"section":"confidenceScore","score":0.85,"reasoning":"Data completeness assessment"}',
  '{"section":"done"}',
  "",
  "MANDATORY: The last line must be {\"section\":\"done\"}.",
  "Do NOT output anything after done. Do NOT output non-JSON text between sections.",
  "If you cannot calculate a ratio because the underlying field is missing, say so in the evidence.",
].join("\n");

// ─── Data prompt builder ──────────────────────────────────────────

function formatVal(v: number | null | undefined): string {
  return v != null ? v.toLocaleString("en-US") : "N/A";
}

function formatPct(v: number | null | undefined): string {
  return v != null ? `${v}%` : "N/A";
}

function buildAnalysisPrompt(
  ticker: string,
  financials: { revenue: number[]; netIncome: number[]; assets: number[]; liabilities: number[]; cashFlow: number[]; metadata: { fiscalPeriods: string[] } },
  ratios: ComputedRatios,
  growth: GrowthMetrics,
  signals: AnomalySignal[],
): string {
  const periods = financials.metadata.fiscalPeriods;
  const hasData = (arr: number[]) => arr.length > 0;

  const available: string[] = [];
  if (hasData(financials.revenue)) available.push("Revenue");
  if (hasData(financials.netIncome)) available.push("Net Income");
  if (hasData(financials.assets)) available.push("Total Assets");
  if (hasData(financials.liabilities)) available.push("Total Liabilities");
  if (hasData(financials.cashFlow)) available.push("Operating Cash Flow");

  const missing: string[] = [];
  if (!hasData(financials.revenue)) missing.push("Revenue");
  if (!hasData(financials.netIncome)) missing.push("Net Income");
  if (!hasData(financials.assets)) missing.push("Total Assets");
  if (!hasData(financials.liabilities)) missing.push("Total Liabilities");
  if (!hasData(financials.cashFlow)) missing.push("Operating Cash Flow");

  const lines: string[] = [
    `Analyse ${ticker.toUpperCase()} using the structured SEC XBRL data below.`,
    ``,
    `─── DATA AVAILABILITY ───`,
    `Fields with data: ${available.length > 0 ? available.join(", ") : "None"}`,
    missing.length > 0 ? `Fields NOT found in SEC XBRL: ${missing.join(", ")}` : "All financial fields are present.",
    `Fiscal periods covered: ${periods.length > 0 ? periods.join(", ") : "No periods retrieved"}`,
    ``,
    `─── FINANCIAL DATA (all values in USD) ───`,
    ``,
  ];

  const padData = (label: string, values: (number | null)[]) => {
    if (values.length === 0) {
      lines.push(`${label}: [No data available from SEC XBRL API]`);
      return;
    }
    const formatted = values.map((v, i) => {
      const period = periods[i] ?? `P${i}`;
      return `${period}: ${formatVal(v)}`;
    });
    lines.push(`${label}: [${formatted.join(", ")}]`);
  };

  padData("Revenue", financials.revenue);
  padData("Net Income", financials.netIncome);
  padData("Total Assets", financials.assets);
  padData("Total Liabilities", financials.liabilities);
  padData("Operating Cash Flow", financials.cashFlow);

  if (hasData(financials.revenue) || hasData(financials.netIncome)) {
    lines.push(``, `─── YoY GROWTH ───`);
    padData("Revenue Growth %", growth.revenueYoY);
    padData("Net Income Growth %", growth.netIncomeYoY);
    lines.push(``, `─── COMPOUND ANNUAL GROWTH RATES ───`);
    lines.push(`Revenue CAGR: ${formatPct(growth.revenueCagr)}`);
    lines.push(`Net Income CAGR: ${formatPct(growth.netIncomeCagr)}`);
    lines.push(`Assets CAGR: ${formatPct(growth.assetCagr)}`);
  }

  if (hasData(financials.assets) || hasData(financials.liabilities) || hasData(financials.revenue)) {
    lines.push(
      ``,
      `─── LATEST PERIOD RATIOS (${last(periods) ?? "N/A"}) ───`,
      `Net Profit Margin: ${formatPct(ratios.netProfitMargin)}`,
      `Return on Assets: ${formatPct(ratios.returnOnAssets)}`,
      `Return on Equity: ${formatPct(ratios.returnOnEquity)}`,
      `Debt-to-Equity: ${formatPct(ratios.debtToEquity)}`,
      `Asset Turnover: ${formatPct(ratios.assetTurnover)}`,
      `Operating Cash Flow Ratio: ${formatPct(ratios.operatingCashFlowRatio)}`,
    );
  }

  if (signals.length > 0) {
    lines.push(``, `─── DATA-DERIVED RISK SIGNALS ───`);
    for (const s of signals) {
      lines.push(`[${s.severity.toUpperCase()}] ${s.message}`);
    }
  }

  lines.push(
    ``,
    `INSTRUCTIONS:`,
    `- Produce ALL 15 sections. Each is one line of JSON.`,
    `- For sections where data is available, cite exact figures and periods.`,
    `- For sections where data is missing, state which SEC XBRL field was not found.`,
    `- Never leave a section empty. If data is missing, explain what is missing and why.`,
    `- Every financial figure MUST be traceable to the data above.`,
  );

  return lines.join("\n");
}

// ─── Agent ─────────────────────────────────────────────────────────

export class FinancialAgent {
  async analyze(ticker: string, options?: AnalyzeOptions): Promise<AgentReport> {
    const onProgress = options?.onProgress;
    const companyName = ticker.toUpperCase();

    // ── Phase 1: Fetch structured XBRL data ──────────────────────
    onProgress?.({ type: "step", id: "fetch-data", label: "Fetching XBRL financial data from SEC", status: "in-progress" });

    let financials: NormalizedFinancials;
    try {
      financials = await extractFinancials(ticker);
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Failed to fetch financial data";
      onProgress?.({ type: "step", id: "fetch-data", label: "Fetching XBRL financial data from SEC", status: "error", details: msg });
      return emptyReport(ticker);
    }

    onProgress?.({ type: "step", id: "fetch-data", label: "Fetching XBRL financial data from SEC", status: "completed" });
    onProgress?.({
      type: "tool-invocation",
      toolName: "extractFinancialData",
      label: "Fetch structured XBRL financial data",
      input: { ticker },
      output: financials,
      durationMs: 0,
      status: "completed",
    });

    // ── Phase 2: Compute ratios ──────────────────────────────────
    onProgress?.({ type: "step", id: "compute-ratios", label: "Computing financial ratios from raw data", status: "in-progress" });

    const ratios = computeRatios(
      last(financials.revenue),
      last(financials.netIncome),
      last(financials.assets),
      last(financials.liabilities),
      last(financials.cashFlow),
    );

    onProgress?.({ type: "step", id: "compute-ratios", label: "Computing financial ratios from raw data", status: "completed" });
    onProgress?.({
      type: "tool-invocation",
      toolName: "calculateFinancialRatios",
      label: "Calculate financial ratios",
      input: { ticker, ...ratios },
      output: ratios,
      durationMs: 0,
      status: "completed",
    });

    // ── Phase 3: Analyze trends ──────────────────────────────────
    onProgress?.({ type: "step", id: "analyze-trends", label: "Analyzing time-series trends and anomalies", status: "in-progress" });

    const growth = computeAllGrowth(financials.revenue, financials.netIncome, financials.assets);
    const signals = detectAnomalies(
      financials.revenue, financials.netIncome,
      financials.assets, financials.liabilities, financials.cashFlow,
    );

    onProgress?.({ type: "step", id: "analyze-trends", label: "Analyzing time-series trends and anomalies", status: "completed" });
    onProgress?.({
      type: "tool-invocation",
      toolName: "calculateGrowthMetrics",
      label: "Calculate growth metrics",
      input: { ticker, periods: financials.metadata.fiscalPeriods },
      output: growth,
      durationMs: 0,
      status: "completed",
    });

    // ── Phase 4: Generate report via LLM reasoning ───────────────
    onProgress?.({ type: "step", id: "generate-report", label: "Generating evidence-backed report", status: "in-progress" });

    const prompt = buildAnalysisPrompt(ticker, financials, ratios, growth, signals);

    const collected: Record<string, unknown> = {};

    const result = streamText({
      model,
      system: SYSTEM_PROMPT,
      prompt,
      temperature: 0.3,
      maxRetries: 1,
    });

    let fullText = "";
    let done = false;

    for await (const part of result.fullStream) {
      if (part.type === "text-delta") {
        fullText += part.text;
        onProgress?.({ type: "text-delta", text: part.text });

        const lines = fullText.split("\n");
        fullText = lines.pop() ?? "";

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed) continue;

          try {
            const obj = JSON.parse(trimmed);
            if (obj.section === "done") {
              done = true;
              onProgress?.({ type: "step", id: "generate-report", label: "Generating evidence-backed report", status: "completed" });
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

   // Compute confidence score based on data completeness of core financial fields
   const nonEmptyFields = [
     financials.revenue.length > 0,
     financials.netIncome.length > 0,
     financials.assets.length > 0,
     financials.liabilities.length > 0,
     financials.cashFlow.length > 0,
   ].filter(Boolean).length;
   const p = nonEmptyFields / 5;
   let computedConfidence = 0.05; // default for empty
   if (p >= 0.8) {
     computedConfidence = 0.9;
   } else if (p >= 0.5) {
     computedConfidence = 0.65;
   } else if (p > 0) {
     computedConfidence = 0.3;
   }
   // Override the LLM's confidence score with our data-driven one
   collected.confidenceScore = {
     score: computedConfidence,
     reasoning: `Based on data completeness: ${Math.round(p * 100)}% of core financial fields (revenue, net income, assets, liabilities, cash flow) have at least one data point.`,
   };

   onProgress?.({ type: "step", id: "generate-report", label: "Generating evidence-backed report", status: "completed" });

   if (!done) {
     return parseCollectedReport(collected, companyName);
   }

   return parseCollectedReport(collected, companyName);
  }
}

// ─── Report helpers ────────────────────────────────────────────────

function emptyReport(ticker: string): AgentReport {
  const empty = { conclusion: "Data unavailable — agent could not retrieve financial data.", evidence: [] as Evidence[] };
  return {
    company: ticker,
    ticker: ticker.toUpperCase(),
    filingDate: "Unknown",
    companySnapshot: "Unable to retrieve company data.",
    executiveSummary: "The agent encountered an error during data retrieval.",
    businessOverview: empty,
    revenueAnalysis: empty,
    profitability: empty,
    liquidity: empty,
    debtAnalysis: empty,
    growth: empty,
    riskFactors: [],
    keyRatios: {},
    strengths: [],
    weaknesses: [],
    recommendation: { verdict: "hold", rationale: "Insufficient data to generate a recommendation." },
    confidenceScore: { score: 0, reasoning: "Data retrieval failed." },
  };
}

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
