"use client";

import { useState } from "react";
import {
  ChevronDown, ChevronRight, Database, FileSearch, Filter,
  BarChart3, TrendingUp, AlertTriangle, Brain, BookOpen,
  ArrowRight, Check, Hash,
} from "lucide-react";
import { cn } from "@/lib/utils";

/* ─── Stage definition ────────────────────── */

interface StageField {
  label: string;
  content: string[];
}

interface MethodologyStage {
  id: number;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  fields: StageField[];
}

const STAGES: MethodologyStage[] = [
  {
    id: 1,
    label: "Data Acquisition",
    icon: Database,
    fields: [
      {
        label: "Purpose",
        content: [
          "Resolve the target company ticker symbol to its SEC Central Index Key (CIK) and retrieve the complete structured company facts dataset from the SEC EDGAR XBRL API. This stage establishes the authoritative data channel from which all downstream financial intelligence is derived.",
          "The CIK is a unique ten-digit identifier assigned by the SEC to each registered entity. Ticker-to-CIK resolution is performed via the official SEC company_tickers.json mapping file, which contains approximately 10,000 actively reporting entities. This mapping is cached in memory with a 10-minute TTL to avoid redundant requests against the SEC rate limit of approximately 10 requests per second.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Ticker symbol (e.g. AAPL, MSFT, NVDA)",
          "SEC EDGAR company_tickers.json mapping endpoint: https://www.sec.gov/files/company_tickers.json",
          "SEC EDGAR Company Facts API endpoint: https://data.sec.gov/api/xbrl/companyfacts/CIK{CIK}.json",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Resolved CIK padded to 10 digits (e.g. 0000320193 for Apple)",
          "Company entity name as registered with the SEC",
          "Raw JSON response containing the full us-gaap taxonomy fact table for the entity",
          "In-memory cache entries for ticker mapping (10 min) and company facts (10 min)",
        ],
      },
      {
        label: "Rationale",
        content: [
          "SEC EDGAR is the single authoritative source for US publicly traded company financial data. Unlike third-party financial data providers, the SEC XBRL API provides raw, unadjusted, audit-submitted data directly from registrants. This eliminates intermediary data transformations that can introduce errors or latency.",
          "The company_tickers.json mapping is the SEC's official ticker-to-CIK cross-reference and is updated daily. Using this source rather than a third-party mapping ensures accuracy and timeliness.",
        ],
      },
    ],
  },
  {
    id: 2,
    label: "Financial Extraction",
    icon: FileSearch,
    fields: [
      {
        label: "Purpose",
        content: [
          "Traverse the us-gaap XBRL taxonomy tree to locate financial concepts relevant to the analysis. The us-gaap taxonomy contains over 16,000 distinct elements. This stage systematically searches for the specific GAAP tags that correspond to the five core financial dimensions required for ratio computation: Revenue, Net Income, Total Assets, Total Liabilities, and Operating Cash Flow.",
          "For each financial dimension, up to 22 equivalent XBRL tags are attempted in order of specificity and prevalence. This multiple-tag fallback strategy accounts for the fact that different companies or reporting periods may use different GAAP tags for economically equivalent concepts. For example, revenue may be reported as Revenues, SalesRevenueNet, RevenueFromContractWithCustomerExcludingAssessedTax, TotalRevenues, or OperatingRevenue depending on the company's industry, business model, and reporting preferences.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Raw JSON object parsed from SEC Company Facts API response",
          "CONCEPT_MAP: 11 financial dimensions mapped to 5-22 equivalent GAAP tag candidates each (total: 54 tag patterns)",
          "us-gaap taxonomy namespace identifiers for concept lookup",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Time-series arrays of fact values for each dimension, tagged with fiscal period (FY2024, FY2023, etc.)",
          "Each fact includes: end date, numeric value (in USD), fiscal year, fiscal period type (FY/Q1-Q4)",
          "Raw concept labels and descriptions from the SEC taxonomy for provenance",
        ],
      },
      {
        label: "Rationale",
        content: [
          "XBRL (eXtensible Business Reporting Language) is the SEC-mandated format for all public company financial filings since 2009. The us-gaap taxonomy provides a standardized namespace for US GAAP financial concepts. However, companies can select from multiple equivalent tags within the taxonomy.",
          "Single-tag lookup would fail for any company using a non-standard or alternative GAAP tag. The multi-tag fallback approach maximizes data coverage across heterogeneous reporting practices while maintaining deterministic, auditable extraction paths.",
        ],
      },
    ],
  },
  {
    id: 3,
    label: "Normalization",
    icon: Filter,
    fields: [
      {
        label: "Purpose",
        content: [
          "Transform raw, multi-period fact arrays into clean, comparable time-series datasets suitable for quantitative analysis. SEC XBRL data contains quarterly (Q1-Q4), semi-annual (H1-H2), and annual (FY) filings interleaved in the same array. Normalization filters to annual filings only, sorts chronologically, deduplicates overlapping periods, and imputes missing derived values.",
          "Equity is computed as Total Assets minus Total Liabilities when direct equity concepts (e.g. StockholdersEquity) are not reported, which is common for financial services firms whose balance sheet structure differs from industrial companies.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Raw fact arrays from Financial Extraction stage (5 dimensions × N periods)",
          "Fiscal period metadata: fy (fiscal year integer), fp (fiscal period: FY/Q1/Q2/Q3/Q4/H1/H2)",
          "frame identifiers for standardized period sequencing",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Annual-only arrays sorted by fiscal year in ascending order",
          "Equity derived as Assets − Liabilities (computed when StockholdersEquity is unavailable)",
          "Deduplicated arrays: where multiple facts exist for the same fiscal year, the latest-filed value is retained",
          "metadata.fiscalPeriods array containing human-readable period labels (e.g. [\"FY2021\", \"FY2022\", \"FY2023\", \"FY2024\"])",
        ],
      },
      {
        label: "Rationale",
        content: [
          "Annual (FY) filings represent the audited, full-year financial statements. Quarterly filings are not audited at the same standard and introduce seasonal noise. Filtering to FY-only ensures that all computations operate on the most reliable, comparable data points.",
          "Equity imputation via the accounting identity (Assets − Liabilities = Equity) is necessary because certain financial services firms report Assets and Liabilities but not Equity as a separate XBRL concept. This imputation follows standard accounting principles and is explicitly documented in the evidence chain.",
        ],
      },
    ],
  },
  {
    id: 4,
    label: "Ratio Engine",
    icon: BarChart3,
    fields: [
      {
        label: "Purpose",
        content: [
          "Compute six standardized financial ratios from the normalized time-series arrays. These ratios span four analytical dimensions: profitability, efficiency, leverage, and cash flow adequacy. Each ratio is calculated using the latest available annual period data and presented as both a raw value and a percentage where applicable.",
          "The ratio set is deliberately minimal: six carefully selected metrics provide comprehensive coverage of financial health without introducing multicollinearity or analytical redundancy.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Normalized time-series arrays: revenue[N], netIncome[N], assets[N], liabilities[N], cashFlow[N]",
          "Latest period values (index N-1) for each dimension",
          "Derived equity = assets[N-1] − liabilities[N-1]",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Net Profit Margin = netIncome / revenue — measures operating efficiency per dollar of revenue",
          "Return on Assets (ROA) = netIncome / assets — measures asset utilization efficiency",
          "Return on Equity (ROE) = netIncome / equity — measures shareholder capital efficiency",
          "Debt-to-Equity (D/E) = liabilities / equity — measures financial leverage and solvency risk",
          "Asset Turnover = revenue / assets — measures revenue generation per dollar of assets",
          "Operating Cash Flow Ratio = cashFlow / liabilities — measures short-term liquidity coverage",
        ],
      },
      {
        label: "Rationale",
        content: [
          "These six ratios were selected based on the DuPont decomposition framework and standard equity analysis practice (Damodaran, 2012; Penman, 2013). Together they capture: profitability (margin, ROA, ROE), operational efficiency (turnover), capital structure risk (D/E), and liquidity adequacy (OCF ratio).",
          "Each ratio is computed using algebraically defined formulas from the normalized arrays. No statistical estimation, imputation, or machine learning is applied at this stage. The determinism ensures that any analyst can independently verify the computed values from the same SEC source data.",
        ],
      },
    ],
  },
  {
    id: 5,
    label: "Trend Analysis",
    icon: TrendingUp,
    fields: [
      {
        label: "Purpose",
        content: [
          "Compute year-over-year (YoY) growth rates and compound annual growth rates (CAGR) across all available fiscal periods for the three primary income dimensions: Revenue, Net Income, and Total Assets. These growth metrics reveal the company's trajectory, momentum, and compound performance over the full reporting window.",
          "YoY growth rates are computed for each consecutive period pair, producing an array of period-over-period growth percentages. CAGR provides a single smoothed growth rate that represents the annualized return over the entire multi-year window, which is more informative than simple average growth for volatile time series.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Normalized arrays: revenue[N], netIncome[N], assets[N] for all available fiscal years",
          "Fiscal period labels for indexing (e.g. FY2021, FY2022, FY2023, FY2024)",
          "Minimum period count constraint: ≥2 periods required for YoY, ≥3 periods required for meaningful CAGR",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Revenue YoY growth rates: [(FY2022-FY2021), (FY2023-FY2022), ...] stored as percentage values",
          "Net Income YoY growth rates: parallel array with same period indexing",
          "Revenue CAGR: annualized growth rate over the full window, computed as (end/start)^(1/years) − 1",
          "Net Income CAGR: annualized net income growth rate",
          "Assets CAGR: annualized total asset growth rate, indicating capital accumulation trajectory",
        ],
      },
      {
        label: "Rationale",
        content: [
          "Growth rates are fundamental signals in equity analysis (Chan, Lakonishok, & Sougiannis, 2001). YoY growth captures recent momentum, while CAGR provides a smoothed long-term trend that is less sensitive to base effects and single-period anomalies.",
          "The CAGR formula (end/start)^(1/N) − 1 is the geometric mean growth rate and is the standard metric for comparing multi-year returns across investments and companies. By computing CAGR for revenue, net income, and assets simultaneously, the system can detect divergences between top-line growth, bottom-line growth, and capital accumulation.",
        ],
      },
    ],
  },
  {
    id: 6,
    label: "Risk Analysis",
    icon: AlertTriangle,
    fields: [
      {
        label: "Purpose",
        content: [
          "Detect anomalous financial patterns and risk signals across five diagnostic dimensions using deterministic rule-based heuristics. Each anomaly signal is classified by severity (low, medium, high) and linked to the specific metric and period where the anomaly was detected. This stage transforms raw quantitative data into actionable risk intelligence.",
          "The anomaly detection rules are designed to identify: (1) year-over-year revenue decline exceeding defined thresholds; (2) net profit margin compression relative to prior periods; (3) rising financial leverage indicated by debt-to-equity increases; (4) negative operating cash flow indicating operational cash burn; and (5) asset efficiency decline where asset growth outpaces revenue growth.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Normalized arrays: revenue[N], netIncome[N], assets[N], liabilities[N], cashFlow[N]",
          "Computed ratios from Ratio Engine stage (for margin and leverage comparison)",
          "YoY growth arrays from Trend Analysis stage (for comparative growth assessment)",
          "Threshold parameters: revenue decline >5% (medium), >15% (high); margin compression >3pp (medium), >10pp (high); leverage increase >30% with D/E >100%; any negative operating cash flow",
        ],
      },
      {
        label: "Outputs",
        content: [
          "AnomalySignal array: each signal contains type identifier, severity classification, human-readable message, source metric name, and the triggering values",
          "Risk types detected: revenue_decline, margin_compression, rising_leverage, negative_operating_cash_flow, asset_efficiency_decline",
          "Aggregate risk factor count for downstream reporting",
        ],
      },
      {
        label: "Rationale",
        content: [
          "Rule-based anomaly detection is preferred over statistical methods for this application because: (a) financial time series are typically short (3-5 annual observations), making statistical approaches unreliable; (b) deterministic rules are auditable and reproducible, consistent with the system's transparency requirements; and (c) the specific anomaly types detected correspond to known financial distress signals documented in the accounting literature (Altman, 1968; Ohlson, 1980).",
          "Threshold parameters are calibrated to detect meaningful deviations while minimizing false positives. The multi-dimensional approach (revenue, margin, leverage, cash flow, efficiency) ensures that risk is assessed holistically rather than through any single metric.",
        ],
      },
    ],
  },
  {
    id: 7,
    label: "LLM Synthesis",
    icon: Brain,
    fields: [
      {
        label: "Purpose",
        content: [
          "Transform the complete set of computed quantitative data, ratios, growth metrics, and risk signals into a structured natural language research report. This stage employs a large language model with a comprehensive system prompt that constrains the model to act as a CFA charterholder and senior equity research analyst. The prompt mandates 15 mandatory report sections and requires that every factual claim be traceable to the underlying structured data.",
          "The LLM receives all computed metrics as structured text in the prompt. It is explicitly instructed to never hallucinate data, to cite exact figures with fiscal period references, and to explain any data gaps transparently. The model operates at temperature 0.3 to balance determinism with linguistic variety.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "Structured analysis prompt containing: ticker, data availability summary (fields present/missing), fiscal periods covered, 5 × N financial data arrays, YoY growth rates, CAGR values, 6 key ratios with interpretations, anomaly signals with severity classifications",
          "System prompt: 280-line instruction set defining role, output format, evidence requirements, and 15-section JSON schema",
          "Model: OpenAI-compatible language model configured via AI_API_KEY, AI_API_BASE_URL, AI_MODEL environment variables",
        ],
      },
      {
        label: "Outputs",
        content: [
          "15 structured JSON sections streamed as individual NDJSON lines: companySnapshot, executiveSummary, businessOverview, revenueAnalysis, profitability, liquidity, debtAnalysis, growth, riskFactors, keyRatios, strengths, weaknesses, recommendation, confidenceScore, and a done sentinel",
          "Each analytical section (businessOverview through growth) contains a conclusion string and an evidence array with individual fact citations",
          "Machine-parsable structure enables real-time progressive rendering as sections arrive",
        ],
      },
      {
        label: "Rationale",
        content: [
          "LLM synthesis is employed for the final interpretation stage because financial analysis inherently requires natural language comprehension: contextualizing metrics within industry norms, synthesizing multiple signals into coherent narratives, and producing investment recommendations that consider both quantitative and qualitative factors.",
          "The structured prompt engineering approach — providing all computed data as typed arrays with explicit availability warnings — converts the LLM from a generative text model into a structured reasoning engine constrained by auditable quantitative data. Temperature 0.3 and explicit anti-hallucination instructions reduce the likelihood of fabricated data while preserving the model's ability to produce fluent analytical prose.",
          "The 15-section NDJSON streaming format enables progressive rendering: as each section completes, it can be displayed immediately in the UI without waiting for the full report. The done sentinel provides a deterministic signal for completion.",
        ],
      },
    ],
  },
  {
    id: 8,
    label: "Evidence Validation",
    icon: BookOpen,
    fields: [
      {
        label: "Purpose",
        content: [
          "Validate that every financial conclusion produced by the LLM is supported by structured evidence objects that link back to the original SEC XBRL source data. Each evidence object contains the minimum fields required for independent verification: source description, extracted data, calculation methodology, filing type, filing date, XBRL concept name, fiscal period, raw value, and a confidence score.",
          "The evidence schema is designed to meet the traceability requirements defined in the system prompt: every section's evidence array must contain at least one entry explaining which SEC data supports (or is unavailable for) each claim. This transforms the report from an opaque AI output into a fully auditable research document.",
        ],
      },
      {
        label: "Inputs",
        content: [
          "LLM-generated report sections, each containing a conclusion string and evidence array",
          "Evidence schema with optional citation fields: filingType (10-K/10-Q), filingDate (YYYY-MM-DD), concept (XBRL tag name), fiscalPeriod (e.g. FY2024), value (raw USD figure), confidence (0-1 score)",
          "Confidence score override: data-driven score computed from completeness of 5 core financial fields (0.05 default, 0.3 for <50% coverage, 0.65 for 50-80%, 0.9 for ≥80%)",
        ],
      },
      {
        label: "Outputs",
        content: [
          "Complete AgentReport with 15 sections, each containing verified evidence objects with SEC provenance data",
          "ConfidenceScore with data-driven score and reasoning string explaining the basis",
          "Evidence count per section and aggregate citation count across all sections",
          "CIK and accession numbers enabling direct SEC EDGAR hyperlink generation for every cited fact",
        ],
      },
      {
        label: "Rationale",
        content: [
          "The dual validation mechanism — LLM-generated evidence plus data-driven confidence scoring — addresses two failure modes: (a) the LLM may produce plausible-sounding but unsupported citations, which is mitigated by requiring every evidence object to include specific SEC fields that can be independently verified; and (b) the LLM's self-assessed confidence may be miscalibrated, which is addressed by overriding the confidence score with a deterministic data-completeness metric.",
          "The evidence schema's optional citation fields systematically encode all information needed to generate SEC EDGAR hyperlinks: the CIK identifies the company, the accessionNumber identifies the specific filing, and the filingType distinguishes 10-K from 10-Q reports. This enables the Evidence Explorer component to generate direct View Filing and View XBRL Viewer links for every cited fact.",
          "Final confidence is computed as the proportion of the five core financial dimensions (revenue, net income, assets, liabilities, cash flow) that have at least one valid data point. This objective metric provides a more reliable confidence estimate than LLM self-assessment while remaining fully transparent and independently computable.",
        ],
      },
    ],
  },
];

/* ─── Stage section ───────────────────────── */

function StageSection({ stage, index }: { stage: MethodologyStage; index: number }) {
  const [expanded, setExpanded] = useState(true);
  const Icon = stage.icon;

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden hover:border-white/[0.09] transition-colors">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06]">
            <Icon className="size-4 text-muted-foreground/50" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground/80">{stage.label}</span>
              <span className="text-[9px] font-mono text-muted-foreground/30">
                {String(index + 1).padStart(2, "0")}/{String(STAGES.length).padStart(2, "0")}
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground/40 mt-0.5">
              {stage.fields[0].content[0].slice(0, 120)}...
            </p>
          </div>
        </div>
        {expanded ? (
          <ChevronDown className="size-3.5 text-muted-foreground/40 shrink-0" />
        ) : (
          <ChevronRight className="size-3.5 text-muted-foreground/40 shrink-0" />
        )}
      </button>

      {/* Body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-4 animate-fade-in border-t border-white/[0.04] pt-3">
          {stage.fields.map((field) => (
            <div key={field.label}>
              <div className="flex items-center gap-1.5 mb-1.5">
                {field.label === "Purpose" && <ArrowRight className="size-3 text-muted-foreground/40" />}
                {field.label === "Inputs" && <Database className="size-3 text-muted-foreground/40" />}
                {field.label === "Outputs" && <Check className="size-3 text-emerald-400/40" />}
                {field.label === "Rationale" && <Hash className="size-3 text-muted-foreground/40" />}
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  {field.label}
                </span>
              </div>
              <div className="space-y-1.5">
                {field.content.map((paragraph, i) => (
                  <p
                    key={i}
                    className={cn(
                      "text-[12px] leading-relaxed pl-4",
                      field.label === "Outputs" && field.content.length > 1
                        ? "text-foreground/70 font-mono text-[11px]"
                        : "text-foreground/60",
                    )}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Main export ─────────────────────────── */

export function MethodologyPanel() {
  const expandedCount = STAGES.length;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <Brain className="size-3.5 text-muted-foreground/40" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            Research Methodology
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground/30 font-mono">
          {STAGES.length} stages
        </span>
      </div>

      {/* Explanatory note */}
      <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-2.5">
        <p className="text-[11px] text-muted-foreground/50 leading-relaxed">
          The FinTrace AI system employs a deterministic, fully auditable eight-stage analysis pipeline.
          Each stage operates on publicly available SEC EDGAR data and produces structured outputs that
          serve as inputs to subsequent stages. No proprietary data sources, black-box models, or
          non-reproducible methods are used for data extraction or quantitative computation.
        </p>
      </div>

      {/* Stage sections */}
      <div className="space-y-2">
        {STAGES.map((stage, i) => (
          <StageSection key={stage.id} stage={stage} index={i} />
        ))}
      </div>

      {/* Footer */}
      <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] px-3 py-2.5">
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/30">
          <BookOpen className="size-2.5 shrink-0" />
          <span>
            References: Altman, E. I. (1968). Financial ratios, discriminant analysis and the prediction of corporate bankruptcy. Journal of Finance, 23(4), 589-609. | Chan, L. K. C., Lakonishok, J., & Sougiannis, T. (2001). The stock market valuation of earnings and book value. Journal of Finance, 56(6), 2251-2277. | Damodaran, A. (2012). Investment Valuation (3rd ed.). Wiley. | Ohlson, J. A. (1980). Financial ratios and the probabilistic prediction of bankruptcy. Journal of Accounting Research, 18(1), 109-131. | Penman, S. H. (2013). Financial Statement Analysis and Security Valuation (5th ed.). McGraw-Hill.
          </span>
        </div>
      </div>
    </div>
  );
}
