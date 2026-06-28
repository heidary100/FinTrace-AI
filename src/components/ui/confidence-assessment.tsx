"use client";

import { useState } from "react";
import {
  Gauge, Database, BarChart3, BookOpen, Calculator, Brain,
  ChevronDown, ChevronRight, Check, X, AlertTriangle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { AgentReport } from "@/agents/framework";

interface ConfidenceAssessmentProps {
  report: AgentReport;
}

interface MetricDef {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  description: string;
}

const METRICS: MetricDef[] = [
  { key: "overall", label: "Overall Confidence", icon: Gauge, description: "Aggregate score across all dimensions" },
  { key: "completeness", label: "Data Completeness", icon: Database, description: "Core financial fields with at least one data point" },
  { key: "coverage", label: "Financial Coverage", icon: BarChart3, description: "Fiscal periods with comprehensive data" },
  { key: "evidence", label: "Evidence Strength", icon: BookOpen, description: "SEC citations and unique XBRL concepts captured" },
  { key: "calculation", label: "Calculation Reliability", icon: Calculator, description: "Financial ratios successfully computed" },
  { key: "narrative", label: "Narrative Reliability", icon: Brain, description: "Report sections with substantive content" },
];

const RATIO_LABELS: Record<string, string> = {
  netProfitMargin: "Net Profit Margin (netIncome / revenue)",
  returnOnAssets: "Return on Assets (netIncome / assets)",
  returnOnEquity: "Return on Equity (netIncome / equity)",
  debtToEquity: "Debt-to-Equity (liabilities / equity)",
  assetTurnover: "Asset Turnover (revenue / assets)",
  operatingCashFlowRatio: "OCF Ratio (cashFlow / liabilities)",
};

const SECTION_LABELS: Record<string, string> = {
  executiveSummary: "Executive Summary",
  companySnapshot: "Company Snapshot",
  businessOverview: "Business Overview",
  revenueAnalysis: "Revenue Analysis",
  profitability: "Profitability",
  liquidity: "Liquidity",
  debtAnalysis: "Debt Analysis",
  growth: "Growth",
  riskFactors: "Risk Factors",
  strengths: "Strengths",
  weaknesses: "Weaknesses",
  recommendation: "Recommendation",
};

/* ─── Derivation ──────────────────────────── */

interface DerivedAssessment {
  overall: { score: number; explanation: string; details: string[] };
  completeness: { score: number; explanation: string; details: string[] };
  coverage: { score: number; explanation: string; details: string[] };
  evidence: { score: number; explanation: string; details: string[] };
  calculation: { score: number; explanation: string; details: string[] };
  narrative: { score: number; explanation: string; details: string[] };
}

function getConceptsUsed(report: AgentReport): Set<string> {
  const all = [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence ?? []),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence ?? []),
  ];
  return new Set(all.filter((e) => e.concept).map((e) => e.concept!));
}

function getPresentFinancialFields(report: AgentReport): string[] {
  const concepts = getConceptsUsed(report);
  const fields: string[] = [];

  const revenueTags = ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet", "RevenueFromContractWithCustomer", "TotalRevenues"];
  if (revenueTags.some((t) => concepts.has(t))) fields.push("Revenue");

  const niTags = ["NetIncomeLoss", "ProfitLoss", "NetIncomeAvailableToCommonStockholders", "NetIncomeFromContinuingOperations"];
  if (niTags.some((t) => concepts.has(t))) fields.push("Net Income");

  const assetTags = ["Assets", "TotalAssets"];
  if (assetTags.some((t) => concepts.has(t))) fields.push("Total Assets");

  const liabTags = ["Liabilities", "TotalLiabilities"];
  if (liabTags.some((t) => concepts.has(t))) fields.push("Total Liabilities");

  const ocfTags = ["NetCashProvidedByOperatingActivities", "NetCashProvidedByUsedInOperatingActivities", "NetCashFromOperatingActivities"];
  if (ocfTags.some((t) => concepts.has(t))) fields.push("Operating Cash Flow");

  return fields;
}

function getMissingFinancialFields(report: AgentReport): string[] {
  const concepts = getConceptsUsed(report);
  const missing: string[] = [];

  const revenueTags = ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet", "RevenueFromContractWithCustomer", "TotalRevenues"];
  if (!revenueTags.some((t) => concepts.has(t))) missing.push("Revenue (tried: Revenues, SalesRevenueNet, RevenueFromContractWithCustomer, TotalRevenues)");

  const niTags = ["NetIncomeLoss", "ProfitLoss", "NetIncomeAvailableToCommonStockholders", "NetIncomeFromContinuingOperations"];
  if (!niTags.some((t) => concepts.has(t))) missing.push("Net Income (tried: NetIncomeLoss, ProfitLoss, NetIncomeAvailableToCommonStockholders)");

  const assetTags = ["Assets", "TotalAssets"];
  if (!assetTags.some((t) => concepts.has(t))) missing.push("Total Assets (tried: Assets, TotalAssets)");

  const liabTags = ["Liabilities", "TotalLiabilities"];
  if (!liabTags.some((t) => concepts.has(t))) missing.push("Total Liabilities (tried: Liabilities, TotalLiabilities)");

  const ocfTags = ["NetCashProvidedByOperatingActivities", "NetCashProvidedByUsedInOperatingActivities", "NetCashFromOperatingActivities"];
  if (!ocfTags.some((t) => concepts.has(t))) missing.push("Operating Cash Flow (tried: NetCashProvidedByOperatingActivities, NetCashFromOperatingActivities)");

  return missing;
}

function getMissingRatios(report: AgentReport): string[] {
  const expected = Object.keys(RATIO_LABELS);
  const present = new Set(Object.keys(report.keyRatios ?? {}));
  return expected.filter((r) => !present.has(r));
}

function getAllEvidence(report: AgentReport): { concept?: string; value?: string; fiscalPeriod?: string }[] {
  return [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence ?? []),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence ?? []),
  ];
}

function assess(report: AgentReport): DerivedAssessment {
  const allEvidence = getAllEvidence(report);
  const conceptsUsed = getConceptsUsed(report);
  const presentFields = getPresentFinancialFields(report);
  const missingFields = getMissingFinancialFields(report);
  const missingRatios = getMissingRatios(report);
  const citations = allEvidence.length;
  const uniqueConcepts = conceptsUsed.size;

  /* Unique fiscal periods across evidence */
  const periods = new Set(allEvidence.filter((e) => e.fiscalPeriod).map((e) => e.fiscalPeriod!));
  const periodCount = periods.size;

  /* Ratios present */
  const ratioCount = Object.keys(report.keyRatios ?? {}).length;
  const expectedRatios = Object.keys(RATIO_LABELS).length; // 6

  /* Section completion */
  const sections: Record<string, string | undefined> = {
    executiveSummary: report.executiveSummary,
    companySnapshot: report.companySnapshot,
    businessOverview: report.businessOverview.conclusion,
    revenueAnalysis: report.revenueAnalysis.conclusion,
    profitability: report.profitability.conclusion,
    liquidity: report.liquidity.conclusion,
    debtAnalysis: report.debtAnalysis.conclusion,
    growth: report.growth.conclusion,
  };
  const sectionsWithContent = Object.values(sections).filter((c) => c && c.length > 10).length;
  const totalSections = 12;

  // ── Overall ──
  const overallScore = report.confidenceScore.score;

  // ── Data Completeness (5 core fields) ──
  const fieldCount = presentFields.length;
  const completenessScore = fieldCount / 5;
  const completenessExplanation = fieldCount === 5
    ? `All 5 core financial fields contain at least one data point.`
    : `${fieldCount}/5 core financial fields have data.`;

  // ── Financial Coverage (fiscal periods) ──
  const coverageScore = Math.min(periodCount / 4, 1); // 4+ periods = full score
  const coverageExplanation = periodCount <= 1
    ? `Only ${periodCount} fiscal period${periodCount === 1 ? "" : "s"} represented in the evidence. Multi-year trend analysis limited.`
    : `${periodCount} fiscal periods covered across all financial dimensions.`;

  // ── Evidence Strength ──
  const evidenceScore = Math.min(
    (citations / 12) * 0.5 + (uniqueConcepts / 6) * 0.5,
    1,
  );
  const evidenceExplanation = citations === 0
    ? `No SEC citations were generated. This may occur when the LLM output does not include structured evidence, or when the XBRL data retrieval returned empty results.`
    : `${citations} total citations across ${uniqueConcepts} unique XBRL concepts.`;

  // ── Calculation Reliability ──
  const calcScore = ratioCount / expectedRatios;
  const calcExplanation = ratioCount === 0
    ? `No financial ratios could be computed. All 6 ratio formulas require at least one valid input from the 5 core financial dimensions.`
    : `${ratioCount}/6 ratios computed successfully.`;

  // ── Narrative Reliability ──
  const narrativeScore = sectionsWithContent / totalSections;
  const narrativeExplanation = sectionsWithContent === 0
    ? `No report sections contain substantive content. The LLM may not have generated any sections, or all sections are empty.`
    : `${sectionsWithContent}/${totalSections} required sections contain substantive analysis.`;

  return {
    overall: {
      score: overallScore,
      explanation: report.confidenceScore.reasoning || "Overall confidence derived from data completeness heuristic.",
      details: [],
    },
    completeness: {
      score: completenessScore,
      explanation: completenessExplanation,
      details: missingFields.length > 0
        ? missingFields.map((f) => `Not found: ${f}`)
        : ["Revenue: found via tags (Revenues, SalesRevenueNet, etc.)", "Net Income: found via tags (NetIncomeLoss, ProfitLoss, etc.)", "Total Assets: found via tags (Assets, TotalAssets)", "Total Liabilities: found via tags (Liabilities, TotalLiabilities)", "Operating Cash Flow: found via tags (NetCashProvidedByOperatingActivities, etc.)"],
    },
    coverage: {
      score: coverageScore,
      explanation: coverageExplanation,
      details: periodCount > 0
        ? [`Fiscal periods: ${Array.from(periods).join(", ")}`]
        : ["No fiscal period metadata available in evidence citations."],
    },
    evidence: {
      score: evidenceScore,
      explanation: evidenceExplanation,
      details: uniqueConcepts > 0
        ? [`${citations} citations from ${uniqueConcepts} GAAP concepts.`]
        : ["No evidence citations with XBRL concept references were generated."],
    },
    calculation: {
      score: calcScore,
      explanation: calcExplanation,
      details: missingRatios.length > 0
        ? missingRatios.map((r) => {
            const label = RATIO_LABELS[r] ?? r;
            if (r === "debtToEquity" || r === "returnOnEquity") return `${label}: equity not determinable from available evidence`;
            if (r === "netProfitMargin") return `${label}: revenue or net income data missing`;
            if (r === "operatingCashFlowRatio") return `${label}: operating cash flow or liability data missing`;
            if (r === "returnOnAssets") return `${label}: net income or asset data missing`;
            if (r === "assetTurnover") return `${label}: revenue or asset data missing`;
            return `${label}: insufficient input data`;
          })
        : ["All 6 ratios computed successfully."],
    },
    narrative: {
      score: narrativeScore,
      explanation: narrativeExplanation,
      details: report.confidenceScore.reasoning
        ? [`LLM reasoning: ${report.confidenceScore.reasoning}`]
        : [],
    },
  };
}

/* ─── Sub-component ───────────────────────── */

function ConfidenceCategory({
  metric,
  assessment,
}: {
  metric: MetricDef;
  assessment: { score: number; explanation: string; details: string[] };
}) {
  const [expanded, setExpanded] = useState(false);
  const Icon = metric.icon;
  const pct = Math.round(assessment.score * 100);

  const status = assessment.score >= 0.8 ? "strong" : assessment.score >= 0.5 ? "moderate" : assessment.score > 0 ? "weak" : "none";

  const statusConfig = {
    strong: { border: "border-emerald-500/15", bg: "bg-emerald-500/[0.04]", dot: "bg-emerald-400", text: "text-emerald-400/90", label: "Strong" },
    moderate: { border: "border-amber-500/15", bg: "bg-amber-500/[0.04]", dot: "bg-amber-400", text: "text-amber-400/90", label: "Moderate" },
    weak: { border: "border-red-500/15", bg: "bg-red-500/[0.04]", dot: "bg-red-400", text: "text-red-400/90", label: "Weak" },
    none: { border: "border-white/[0.04]", bg: "bg-white/[0.01]", dot: "bg-muted-foreground/20", text: "text-muted-foreground/40", label: "No Data" },
  }[status];

  const isLow = status === "weak" || status === "none";
  const hasDetails = assessment.details.length > 0;

  return (
    <div className={cn(
      "rounded-xl border transition-[border-color,background-color] duration-200",
      statusConfig.border,
      statusConfig.bg,
      hasDetails && "hover:border-white/[0.1]",
    )}>
      {/* Header */}
      <button
        onClick={() => hasDetails && setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center gap-3 px-4 py-3 text-left",
          hasDetails && "hover:bg-white/[0.02]",
        )}
      >
        <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06]">
          <Icon className="size-4 text-muted-foreground/50" />
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="text-sm font-semibold text-foreground/80">{metric.label}</span>
            <Badge
              variant={status === "strong" ? "success" : status === "moderate" ? "warning" : status === "weak" ? "destructive" : "outline"}
              className="text-[9px] px-1.5 py-0"
            >
              {statusConfig.label}
            </Badge>
          </div>
          <p className="text-[11px] text-muted-foreground/50 mt-0.5 leading-relaxed">{assessment.explanation}</p>
        </div>

        <div className="shrink-0 flex items-center gap-2">
          {/* Score circle */}
          <div className="relative flex items-center justify-center size-10">
            <svg className="size-10 -rotate-90" viewBox="0 0 36 36">
              <circle
                cx="18" cy="18" r="15.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                className="text-white/[0.04]"
              />
              <circle
                cx="18" cy="18" r="15.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeDasharray={`${assessment.score * 100} ${100 - assessment.score * 100}`}
                strokeLinecap="round"
                className={cn(
                  "transition-all duration-700",
                  status === "strong" && "text-emerald-400",
                  status === "moderate" && "text-amber-400",
                  status === "weak" && "text-red-400",
                  status === "none" && "text-muted-foreground/20",
                )}
              />
            </svg>
            <span className={cn(
              "absolute text-[10px] font-semibold font-mono tabular-nums",
              statusConfig.text,
            )}>
              {pct}%
            </span>
          </div>

          {hasDetails && (
            expanded ? <ChevronDown className="size-3 text-muted-foreground/30" /> : <ChevronRight className="size-3 text-muted-foreground/30" />
          )}
        </div>
      </button>

      {/* Details */}
      {expanded && hasDetails && (
        <div className="px-4 pb-4 space-y-2 animate-fade-in border-t border-white/[0.04] pt-3">
          {isLow && (
            <div className="flex items-start gap-2 rounded-lg bg-amber-500/5 border border-amber-500/10 px-3 py-2">
              <AlertTriangle className="size-3 text-amber-400/60 mt-0.5 shrink-0" />
              <p className="text-[10px] text-amber-400/60 leading-relaxed">
                {metric.key === "completeness" && "Financial data is incomplete. The following SEC concepts were not found in the company's XBRL filing."}
                {metric.key === "calculation" && "Ratio computation was limited. The following ratios could not be calculated due to missing input concepts."}
                {metric.key === "narrative" && "Some report sections may have limited content due to data gaps."}
                {metric.key === "evidence" && "Evidence citations are limited, which may reduce the traceability of specific claims."}
                {metric.key === "coverage" && "Limited fiscal period coverage reduces the reliability of trend analysis and CAGR calculations."}
                {metric.key === "overall" && "The overall confidence is reduced due to gaps in one or more underlying dimensions."}
              </p>
            </div>
          )}
          {assessment.details.map((detail, i) => (
            <div key={i} className="flex items-start gap-2 text-[11px]">
              {detail.startsWith("Not found") ? (
                <X className="size-3 text-red-400/50 mt-0.5 shrink-0" />
              ) : detail.startsWith("Fiscal periods") || detail.startsWith("Revenue: found") || detail.startsWith("All 6 ratios") ? (
                <Check className="size-3 text-emerald-400/50 mt-0.5 shrink-0" />
              ) : (
                <span className="size-3 flex items-center justify-center text-muted-foreground/30 mt-0.5 shrink-0">·</span>
              )}
              <span className={cn(
                "text-foreground/60",
                detail.startsWith("Not found") && "text-red-400/70 font-mono text-[10px]",
                detail.startsWith("Revenue: found") && "text-emerald-400/60 font-mono text-[10px]",
                detail.startsWith("Fiscal periods") && "text-foreground/70 font-mono text-[10px]",
              )}>
                {detail}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─── Main export ─────────────────────────── */

export function ConfidenceAssessment({ report }: ConfidenceAssessmentProps) {
  const assessment = assess(report);

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <Gauge className="size-3.5 text-muted-foreground/40" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            Confidence Assessment
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/40">
          <span className={cn(
            "font-semibold font-mono",
            assessment.overall.score >= 0.7 ? "text-emerald-400" : assessment.overall.score >= 0.4 ? "text-amber-400" : "text-red-400",
          )}>
            {Math.round(assessment.overall.score * 100)}%
          </span>
          <span className="text-muted-foreground/20">·</span>
          <span>{METRICS.length} dimensions</span>
        </div>
      </div>

      {/* Assessment cards */}
      <div className="space-y-2">
        {METRICS.map((metric) => (
          <ConfidenceCategory
            key={metric.key}
            metric={metric}
            assessment={assessment[metric.key as keyof DerivedAssessment]}
          />
        ))}
      </div>

      {/* Footer */}
      <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] px-3 py-2.5">
        <p className="text-[10px] text-muted-foreground/30 leading-relaxed">
          Confidence is derived from a deterministic data completeness heuristic applied to the SEC XBRL retrieval results, not from LLM self-assessment. Each dimension evaluates a distinct aspect of data quality and analytical reliability.
        </p>
      </div>
    </div>
  );
}
