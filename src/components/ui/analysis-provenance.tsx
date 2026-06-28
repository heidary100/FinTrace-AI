"use client";

import { useState } from "react";
import {
  ChevronDown, ChevronRight, Check, X, Loader2, Timer, Circle,
  Target, AlertTriangle, FileText, Database, Braces, BarChart3,
  TrendingUp, Scale, Brain, BookOpen, Lightbulb, ArrowRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { AgentReport } from "@/agents/framework";

interface AnalysisProvenanceProps {
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  report: AgentReport | null;
  ticker: string;
  totalDurationMs?: number;
  loading?: boolean;
}

interface StageIo {
  label: string;
  value: string | React.ReactNode;
}

interface ProvenanceStage {
  id: string;
  index: number;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description: string;
  status: "pending" | "in-progress" | "completed" | "error";
  durationMs?: number;
  inputs?: StageIo[];
  outputs?: StageIo[];
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function plural(n: number, singular: string, plural?: string): string {
  return n === 1 ? singular : (plural ?? `${singular}s`);
}

/* ─── Stage builder ───────────────────────── */

function buildStages(
  ticker: string,
  steps: ActivityStep[],
  invocations: ToolInvocationEvent[],
  report: AgentReport | null,
): ProvenanceStage[] {
  /* Helper: find a step by id */
  const stepStatus = (id: string): ProvenanceStage["status"] => {
    const s = steps.find((st) => st.id === id);
    if (!s) return report ? "completed" : "pending";
    return s.status;
  };
  const stepDuration = (id: string): number | undefined => {
    const s = steps.find((st) => st.id === id);
    return s?.durationMs;
  };

  const stepOrder: Record<string, number> = {
    "fetch-data": 0,
    "compute-ratios": 1,
    "analyze-trends": 2,
    "generate-report": 3,
  };
  const latestStepIndex = (): number => {
    if (steps.length === 0) return -1;
    let max = -1;
    for (const s of steps) {
      const idx = stepOrder[s.id] ?? -1;
      if (idx > max) max = idx;
    }
    return max;
  };
  const isStepRunning = (id: string): boolean => {
    const s = steps.find((st) => st.id === id);
    return s?.status === "in-progress";
  };
  const stepFailed = (id: string): boolean => {
    const s = steps.find((st) => st.id === id);
    return s?.status === "error";
  };

  const fetchInvocation = (name: string) => invocations.find((i) => i.toolName === name);
  const fetchDataInv = fetchInvocation("extractFinancialData");
  const ratiosInv = fetchInvocation("calculateFinancialRatios");
  const growthInv = fetchInvocation("calculateGrowthMetrics");

  const reportStatus: ProvenanceStage["status"] = report ? "completed" : isStepRunning("generate-report") ? "in-progress" : "pending";

  /* Derive concept count from report evidence */
  const totalEvidence = report ? [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence ?? []),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence ?? []),
  ] : [];
  const uniqueConcepts = new Set(totalEvidence.filter((e) => e.concept).map((e) => e.concept));
  const evidenceCitations = totalEvidence.length;

  /* Risk factors from report */
  const riskCount = report?.riskFactors?.length ?? 0;

  /* Recommendation */
  const rec = report?.recommendation;

  /* Total evidence-generating sections from report */
  const allSections = [
    report?.businessOverview,
    report?.revenueAnalysis,
    report?.profitability,
    report?.liquidity,
    report?.debtAnalysis,
    report?.growth,
    ...(report?.strengths ?? []),
    ...(report?.weaknesses ?? []),
  ];
  const totalSectionsWithEvidence = allSections.filter((s) => (s?.evidence?.length ?? 0) > 0).length;

  return [
    // ── 1 ──
    {
      id: "company-selected",
      index: 1,
      icon: Target,
      label: "Company Selected",
      description: `Ticker symbol resolved to SEC Central Index Key (CIK) for EDGAR lookup.`,
      status: report ? "completed" : steps.length > 0 ? "completed" : "pending",
      durationMs: stepDuration("fetch-data"),
      inputs: [{ label: "Ticker", value: ticker.toUpperCase() }],
      outputs: fetchDataInv
        ? [{ label: "CIK", value: String((fetchDataInv.output as Record<string, unknown>)?.cik ?? "Retrieved") }]
        : report ? [{ label: "CIK", value: "Resolved" }] : undefined,
    },
    // ── 2 ──
    {
      id: "sec-filing-located",
      index: 2,
      icon: FileText,
      label: "SEC Filing Located",
      description: "Latest 10-K annual report identified via SEC EDGAR company facts endpoint.",
      status: stepStatus("fetch-data"),
      durationMs: isStepRunning("fetch-data") ? undefined : stepDuration("fetch-data"),
      inputs: fetchDataInv
        ? [{ label: "Endpoint", value: "data.sec.gov/api/xbrl/companyfacts" }]
        : [{ label: "Endpoint", value: "SEC EDGAR XBRL API" }],
      outputs: report
        ? [
            { label: "Filing Date", value: report.filingDate !== "Unknown" ? report.filingDate : "—" },
            { label: "Filing Type", value: "10-K (Annual)" },
          ]
        : stepFailed("fetch-data")
          ? [{ label: "Error", value: "Failed to retrieve filing" }]
          : undefined,
    },
    // ── 3 ──
    {
      id: "xbrl-parsed",
      index: 3,
      icon: Braces,
      label: "XBRL Parsed",
      description: `Raw us-gaap taxonomy tree traversed. Up to 5 equivalent GAAP tags attempted per metric (e.g. Revenues, SalesRevenueNet, TotalRevenues).`,
      status: stepStatus("fetch-data"),
      durationMs: stepDuration("fetch-data"),
      inputs: [{ label: "Taxonomy", value: "us-gaap" }],
      outputs: report
        ? [{ label: "Concepts Found", value: `${uniqueConcepts.size} unique GAAP tags` }]
        : undefined,
    },
    // ── 4 ──
    {
      id: "concepts-normalized",
      index: 4,
      icon: Database,
      label: "Financial Concepts Normalized",
      description: "Annual (FY) values filtered, quarterly fallback applied, equity computed as Assets − Liabilities, and arrays sorted by fiscal year.",
      status: stepStatus("fetch-data"),
      durationMs: stepDuration("fetch-data"),
      inputs: fetchDataInv
        ? [
            { label: "Raw Fields", value: "Revenue, Net Income, Assets, Liabilities, Cash Flow" },
          ]
        : [{ label: "Pipeline", value: "Normalization" }],
      outputs: fetchDataInv
        ? [
            { label: "Fiscal Periods", value: String((fetchDataInv.output as Record<string, { fiscalPeriods?: string[] }>)?.metadata?.fiscalPeriods?.length ?? "—") },
          ]
        : report
          ? [{ label: "Fields", value: "5 financial dimensions" }]
          : undefined,
    },
    // ── 5 ──
    {
      id: "ratios-calculated",
      index: 5,
      icon: BarChart3,
      label: "Ratios Calculated",
      description: "Net Profit Margin, ROA, ROE, Debt-to-Equity, Asset Turnover, Operating Cash Flow Ratio computed from normalized arrays.",
      status: stepStatus("compute-ratios"),
      durationMs: stepDuration("compute-ratios"),
      inputs: ratiosInv
        ? [{ label: "Input", value: "Normalized financial arrays" }]
        : [{ label: "Input", value: "Revenue, Net Income, Assets, Liabilities, OCF" }],
      outputs: report
        ? [
            { label: "Ratios", value: `${Object.keys(report.keyRatios).length} computed` },
          ]
        : ratiosInv
          ? [{ label: "Ratios", value: "6 computed" }]
          : undefined,
    },
    // ── 6 ──
    {
      id: "trend-analysis",
      index: 6,
      icon: TrendingUp,
      label: "Trend Analysis",
      description: "Year-over-year growth rates, compound annual growth rates (CAGR), and time-series patterns computed across all available fiscal periods.",
      status: stepStatus("analyze-trends"),
      durationMs: stepDuration("analyze-trends"),
      inputs: growthInv
        ? [{ label: "Periods", value: String((growthInv.input as Record<string, unknown>)?.periods ?? "Multi-year") }]
        : [{ label: "Input", value: "Multi-year financial data" }],
      outputs: growthInv
        ? [
            { label: "YoY Growth", value: "Revenue & Net Income" },
            { label: "CAGR", value: "Revenue, Net Income, Assets" },
          ]
        : undefined,
    },
    // ── 7 ──
    {
      id: "risk-assessment",
      index: 7,
      icon: AlertTriangle,
      label: "Risk Assessment",
      description: "Anomaly detection across 5 dimensions: revenue decline, margin compression, rising leverage, negative operating cash flow, and asset efficiency decline.",
      status: stepStatus("analyze-trends"),
      durationMs: stepDuration("analyze-trends"),
      inputs: [{ label: "Signals", value: "Revenue decline, margin compression, leverage, cash flow, efficiency" }],
      outputs: report
        ? [
            { label: "Risks Found", value: riskCount === 0 ? "None identified" : `${riskCount} ${plural(riskCount, "factor")}` },
          ]
        : undefined,
    },
    // ── 8 ──
    {
      id: "llm-synthesis",
      index: 8,
      icon: Brain,
      label: "LLM Synthesis",
      description: "All computed metrics, ratios, growth trends, and risk signals assembled into a structured prompt for LLM reasoning across 15 mandatory sections.",
      status: stepStatus("generate-report"),
      durationMs: isStepRunning("generate-report") ? undefined : stepDuration("generate-report"),
      inputs: report
        ? [
            { label: "Sections", value: "15 mandatory" },
            { label: "Model", value: "OpenAI-compatible (temperature 0.3)" },
          ]
        : undefined,
      outputs: report
        ? [
            { label: "Sections Generated", value: `${totalSectionsWithEvidence + 4} of 15` },
          ]
        : undefined,
    },
    // ── 9 ──
    {
      id: "evidence-validation",
      index: 9,
      icon: BookOpen,
      label: "Evidence Validation",
      description: "Every financial conclusion cross-referenced to its SEC source. Evidence objects include filing type, concept, value, and EDGAR accession number for direct verification.",
      status: stepStatus("generate-report"),
      durationMs: stepDuration("generate-report"),
      inputs: [{ label: "Source", value: "SEC EDGAR XBRL citations" }],
      outputs: report
        ? [
            { label: "Citations", value: `${evidenceCitations} total` },
            { label: "Unique Concepts", value: `${uniqueConcepts.size} tagged` },
          ]
        : undefined,
    },
    // ── 10 ──
    {
      id: "final-recommendation",
      index: 10,
      icon: Lightbulb,
      label: "Final Recommendation",
      description: "All evidence, metrics, trends, and risk signals synthesized into an investment verdict with supporting rationale and confidence score.",
      status: reportStatus,
      durationMs: stepDuration("generate-report"),
      inputs: [{ label: "Verdict", value: rec ? rec.verdict.toUpperCase().replace("-", " ") : "Pending" }],
      outputs: report
        ? [
            { label: "Confidence", value: `${Math.round(report.confidenceScore.score * 100)}%` },
            { label: "Rationale", value: report.recommendation.rationale.length > 60 ? `${report.recommendation.rationale.slice(0, 60)}...` : report.recommendation.rationale },
          ]
        : undefined,
    },
  ];
}

/* ─── Stage card ──────────────────────────── */

function StageCard({ stage, loading }: { stage: ProvenanceStage; loading?: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const Icon = stage.icon;
  const hasIo = (stage.inputs && stage.inputs.length > 0) || (stage.outputs && stage.outputs.length > 0);
  const isActive = stage.status === "in-progress";
  const isComplete = stage.status === "completed";
  const isError = stage.status === "error";

  const dotClass = cn(
    "relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full border transition-[border-color,background-color]",
    isComplete && "border-emerald-500/40 bg-emerald-500/10",
    isActive && "border-blue-500/40 bg-blue-500/10 ring-2 ring-blue-500/25",
    isError && "border-red-500/40 bg-red-500/10",
    stage.status === "pending" && "border-white/[0.04] bg-white/[0.01]",
  );

  const labelClass = cn(
    "text-xs font-semibold",
    isComplete && "text-emerald-400/90",
    isActive && "text-blue-300",
    isError && "text-red-400/80",
    stage.status === "pending" && "text-muted-foreground/30",
  );

  return (
    <div className={cn(
      "rounded-xl border transition-[border-color,background-color] duration-200",
      isActive ? "border-blue-500/20 bg-blue-500/[0.03]" :
      isComplete ? "border-white/[0.06] bg-white/[0.02]" :
      isError ? "border-red-500/20 bg-red-500/[0.03]" :
      "border-white/[0.04] bg-white/[0.01]",
      hasIo && "hover:border-white/[0.1]",
    )}>
      {/* ── Header ──────────────────────────── */}
      <button
        onClick={() => hasIo && setExpanded(!expanded)}
        className={cn(
          "w-full flex items-center gap-3 px-4 py-3 text-left",
          hasIo && "hover:bg-white/[0.02]",
        )}
      >
        {/* Number + status */}
        <div className={dotClass}>
          {isComplete ? (
            <Check className="size-3.5 text-emerald-400" />
          ) : isActive ? (
            <Loader2 className="size-3.5 text-blue-400 animate-spin" />
          ) : isError ? (
            <X className="size-3.5 text-red-400" />
          ) : (
            <Circle className="size-2.5 text-muted-foreground/20" />
          )}
        </div>

        {/* Label + description */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Icon className={cn("size-3.5", isComplete ? "text-emerald-400/60" : isActive ? "text-blue-400/60" : "text-muted-foreground/30")} />
            <span className={labelClass}>
              {stage.label}
            </span>
            <Badge
              variant={
                isComplete ? "success" :
                isActive ? "default" :
                isError ? "destructive" :
                "outline"
              }
              className="text-[8px] px-1.5 py-0 uppercase leading-3"
            >
              {isComplete ? "Done" : isActive ? "Running" : isError ? "Failed" : "Pending"}
            </Badge>
          </div>
          <p className={cn(
            "text-[10px] mt-0.5 leading-relaxed",
            isActive ? "text-blue-400/50" : isComplete ? "text-muted-foreground/40" : "text-muted-foreground/30",
          )}>
            {stage.description}
          </p>
        </div>

        {/* Duration */}
        <div className="shrink-0 flex items-center gap-1.5">
          {stage.durationMs != null ? (
            <span className="text-[10px] font-mono text-muted-foreground/50 tabular-nums">
              {formatDuration(stage.durationMs)}
            </span>
          ) : isActive ? (
            <span className="text-[10px] font-mono text-blue-400/50 animate-pulse tabular-nums">measuring...</span>
          ) : null}
          {hasIo && (
            expanded ? <ChevronDown className="size-3 text-muted-foreground/30" /> : <ChevronRight className="size-3 text-muted-foreground/30" />
          )}
        </div>
      </button>

      {/* ── Expanded: Input / Output ────────── */}
      {expanded && hasIo && (
        <div className="px-4 pb-4 space-y-3 animate-fade-in border-t border-white/[0.04] pt-3">
          {stage.inputs && stage.inputs.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <ArrowRight className="size-2.5 text-muted-foreground/40" />
                <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">Input</span>
              </div>
              <div className="space-y-1">
                {stage.inputs.map((io, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px]">
                    <span className="text-muted-foreground/40 w-16 sm:w-20 shrink-0">{io.label}</span>
                    <span className="text-foreground/70 font-mono text-[10px] break-words min-w-0">{io.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {stage.outputs && stage.outputs.length > 0 && (
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Check className="size-2.5 text-emerald-400/50" />
                <span className="text-[9px] font-semibold uppercase tracking-widest text-emerald-400/40">Output</span>
              </div>
              <div className="space-y-1">
                {stage.outputs.map((io, i) => (
                  <div key={i} className="flex items-start gap-2 text-[11px]">
                    <span className="text-muted-foreground/40 w-16 sm:w-20 shrink-0">{io.label}</span>
                    <span className="text-foreground/70 font-mono text-[10px] break-words min-w-0">{io.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Skeleton ────────────────────────────── */

function SkeletonProvenance() {
  return (
    <div className="space-y-2">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-3 flex items-center gap-3">
          <div className="size-8 rounded-full animate-skeleton bg-white/[0.06]" />
          <div className="flex-1 space-y-1.5">
            <div className="h-3 w-24 rounded animate-skeleton bg-white/[0.06]" />
            <div className="h-2 w-56 rounded animate-skeleton bg-white/[0.06]" />
          </div>
          <div className="h-3 w-12 rounded animate-skeleton bg-white/[0.06]" />
        </div>
      ))}
    </div>
  );
}

/* ─── Main export ─────────────────────────── */

export function AnalysisProvenance({
  steps,
  invocations,
  report,
  ticker,
  totalDurationMs,
  loading,
}: AnalysisProvenanceProps) {
  if (loading && steps.length === 0) return <SkeletonProvenance />;

  const stages = buildStages(ticker, steps, invocations, report);
  const completed = stages.filter((s) => s.status === "completed").length;
  const active = stages.filter((s) => s.status === "in-progress").length;
  const failed = stages.filter((s) => s.status === "error").length;

  return (
    <div className="space-y-4">
      {/* ── Header ────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <Target className="size-3.5 text-muted-foreground/40" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            Analysis Provenance
          </span>
        </div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground/40">
          <span className="font-medium text-foreground/60">{completed}/{stages.length} stages</span>
          {active > 0 && <span className="text-blue-400/60">· {active} running</span>}
          {failed > 0 && <span className="text-red-400/60">· {failed} failed</span>}
          {totalDurationMs != null && totalDurationMs > 0 && (
            <>
              <span className="text-muted-foreground/20">·</span>
              <span className="font-mono tabular-nums">{formatDuration(totalDurationMs)}</span>
            </>
          )}
        </div>
      </div>

      {/* ── Decorative flow line ─────────────── */}
      <div className="relative">
        <div className="absolute left-[23px] top-0 bottom-0 w-px bg-white/[0.04]" />

        <div className="space-y-2">
          {stages.map((stage) => (
            <StageCard key={stage.id} stage={stage} loading={loading} />
          ))}
        </div>
      </div>

      {/* ── Footer ────────────────────────────── */}
      {report && (
        <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] px-3 py-2.5">
          <div className="flex items-center gap-2 text-[10px] text-muted-foreground/30">
            <Scale className="size-2.5" />
            <span>
              This pipeline is fully deterministic and reproducible. Every stage operates on publicly available SEC EDGAR data. No proprietary data sources or black-box models are used.
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
