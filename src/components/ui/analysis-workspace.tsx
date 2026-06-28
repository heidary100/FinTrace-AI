"use client";

import { useMemo } from "react";
import {
  TrendingUp, DollarSign, Droplets, Scale, TrendingDown,
  AlertTriangle, Lightbulb, Building2, FileText, BarChart3, RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { AnalysisCard } from "@/components/ui/analysis-card";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import type { AgentReport } from "@/agents/framework";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";

type AnalysisState = "empty" | "loading" | "partial" | "complete" | "error";

interface AnalysisWorkspaceProps {
  report: AgentReport | null;
  loading: boolean;
  error: string | null;
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  profile: CompanyProfile | null;
  selectedTicker: string | null;
  totalDurationMs: number;
  onRetry: () => void;
}

function deriveState(report: AgentReport | null, loading: boolean, error: string | null): AnalysisState {
  if (error) return "error";
  if (!report && loading) return "loading";
  if (!report && !loading) return "empty";

  const hasContent = report ? (
    (report.executiveSummary?.length ?? 0) > 0 ||
    (report.revenueAnalysis?.conclusion?.length ?? 0) > 0 ||
    (report.profitability?.conclusion?.length ?? 0) > 0
  ) : false;

  if (!hasContent) return loading ? "loading" : "empty";
  if (loading) return "partial";

  const allDone = (
    (report?.executiveSummary?.length ?? 0) > 0 &&
    (report?.revenueAnalysis?.conclusion?.length ?? 0) > 0 &&
    (report?.profitability?.conclusion?.length ?? 0) > 0 &&
    (report?.liquidity?.conclusion?.length ?? 0) > 0 &&
    (report?.debtAnalysis?.conclusion?.length ?? 0) > 0 &&
    (report?.growth?.conclusion?.length ?? 0) > 0 &&
    (report?.recommendation?.rationale?.length ?? 0) > 0
  );
  return allDone ? "complete" : "partial";
}

function deriveTrend(conclusion: string): "up" | "down" | "flat" | undefined {
  if (!conclusion) return undefined;
  const lower = conclusion.toLowerCase();
  const upWords = ["increased", "grew", "rose", "expanded", "improved", "higher", "growth", "positive", "strong"];
  const downWords = ["decreased", "declined", "fell", "dropped", "contracted", "deteriorated", "lower", "negative", "weak"];
  const up = upWords.some((w) => lower.includes(w));
  const down = downWords.some((w) => lower.includes(w));
  if (up && !down) return "up";
  if (down && !up) return "down";
  return "flat";
}

function buildMetrics(report: AgentReport): Record<string, { label: string; value: string }[]> {
  const result: Record<string, { label: string; value: string }[]> = {};
  if (report.keyRatios?.netProfitMargin) result.profitability = [{ label: "Net Margin", value: report.keyRatios.netProfitMargin.value }];
  if (report.keyRatios?.returnOnEquity) result.profitability = [...(result.profitability ?? []), { label: "ROE", value: report.keyRatios.returnOnEquity.value }];
  if (report.keyRatios?.returnOnAssets) result.profitability = [...(result.profitability ?? []), { label: "ROA", value: report.keyRatios.returnOnAssets.value }];
  if (report.keyRatios?.debtToEquity) result.liquidity = [{ label: "D/E", value: report.keyRatios.debtToEquity.value }];
  if (report.keyRatios?.operatingCashFlowRatio) result.liquidity = [...(result.liquidity ?? []), { label: "OCF Ratio", value: report.keyRatios.operatingCashFlowRatio.value }];
  if (report.keyRatios?.assetTurnover) result.growth = [{ label: "Asset Turnover", value: report.keyRatios.assetTurnover.value }];
  return result;
}

function hasInsightContent(conclusion?: string): boolean {
  return (conclusion?.length ?? 0) > 0;
}

/* ─── States ──────────────────────────────── */

function EmptyState({ onSelect }: { onSelect: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="size-16 rounded-2xl border border-dashed border-white/[0.06] flex items-center justify-center mb-6">
        <FileText className="size-7 text-muted-foreground/20" />
      </div>
      <p className="text-base text-muted-foreground/50 font-medium">No analysis data available</p>
      <p className="text-sm text-muted-foreground/30 mt-2">Select a company from the homepage to begin.</p>
      <button onClick={onSelect} className="mt-6 px-4 py-2 rounded-lg border border-white/[0.08] bg-white/[0.04] text-sm text-foreground/60 hover:bg-white/[0.08] transition-colors">
        Return to Company Selection
      </button>
    </div>
  );
}

function LoadingState() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 p-4 sm:p-5">
      <div className="lg:col-span-1 space-y-3">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
              <div className="h-3 w-24 rounded animate-skeleton bg-white/[0.06]" />
            </div>
            <div className="space-y-1.5 pl-6">
              <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "85%" }} />
              <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "60%" }} />
            </div>
          </div>
        ))}
      </div>
      <div className="lg:col-span-2 space-y-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-2">
            <div className="flex items-center gap-2">
              <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
              <div className="h-3 w-32 rounded animate-skeleton bg-white/[0.06]" />
            </div>
            <div className="space-y-1.5 pl-6">
              <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "90%" }} />
              <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "70%" }} />
              <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "80%" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ErrorState({ error, onRetry, onViewLogs }: { error: string; onRetry: () => void; onViewLogs?: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="size-16 rounded-2xl border border-red-500/10 bg-red-500/5 flex items-center justify-center mb-6">
        <AlertTriangle className="size-7 text-red-400/60" />
      </div>
      <p className="text-base text-red-400/70 font-medium mb-2">Analysis Error</p>
      <p className="text-sm text-muted-foreground/50 max-w-md text-center leading-relaxed mb-6">{error}</p>
      <div className="flex items-center gap-3">
        <button onClick={onRetry} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.08] bg-white/[0.04] text-sm text-foreground/60 hover:bg-white/[0.08] transition-colors">
          <RotateCcw className="size-3.5" /> Retry Analysis
        </button>
        {onViewLogs && (
          <button onClick={onViewLogs} className="px-4 py-2 rounded-lg text-sm text-muted-foreground/40 hover:text-foreground/60 transition-colors">
            View Logs
          </button>
        )}
      </div>
    </div>
  );
}

/* ─── Main export ─────────────────────────── */

export function AnalysisWorkspace({
  report, loading, error, steps, invocations, profile, selectedTicker, totalDurationMs, onRetry,
}: AnalysisWorkspaceProps) {
  const state = deriveState(report, loading, error);
  const matrics = report ? buildMetrics(report) : {};
  const secLabel = "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

  // Empty state
  if (state === "empty") {
    return (
      <div className="p-4 sm:p-5">
        <EmptyState onSelect={onRetry} />
      </div>
    );
  }

  // Error state
  if (state === "error") {
    return (
      <div className="p-4 sm:p-5">
        <ErrorState error={error ?? "Unknown error"} onRetry={onRetry} />
      </div>
    );
  }

  // Loading state (no data at all)
  if (state === "loading" && !report) {
    return <LoadingState />;
  }

  // Partial or Complete state — render the full workspace
  const isComplete = state === "complete";
  const sections = report ? [
    {
      id: "revenue",
      title: "Revenue Analysis",
      icon: TrendingUp,
      summary: report.revenueAnalysis?.conclusion,
      metrics: matrics.profitability,
      evidence: report.revenueAnalysis?.evidence,
      trend: deriveTrend(report.revenueAnalysis?.conclusion),
      status: hasInsightContent(report.revenueAnalysis?.conclusion) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
    },
    {
      id: "profitability",
      title: "Profitability",
      icon: DollarSign,
      summary: report.profitability?.conclusion,
      metrics: matrics.profitability,
      evidence: report.profitability?.evidence,
      trend: deriveTrend(report.profitability?.conclusion),
      status: hasInsightContent(report.profitability?.conclusion) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
    },
    {
      id: "liquidity",
      title: "Liquidity Assessment",
      icon: Droplets,
      summary: report.liquidity?.conclusion,
      metrics: matrics.liquidity,
      evidence: report.liquidity?.evidence,
      trend: deriveTrend(report.liquidity?.conclusion),
      status: hasInsightContent(report.liquidity?.conclusion) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
    },
    {
      id: "debt",
      title: "Debt Analysis",
      icon: Scale,
      summary: report.debtAnalysis?.conclusion,
      metrics: matrics.liquidity,
      evidence: report.debtAnalysis?.evidence,
      trend: deriveTrend(report.debtAnalysis?.conclusion),
      status: hasInsightContent(report.debtAnalysis?.conclusion) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
    },
    {
      id: "growth",
      title: "Growth Trajectory",
      icon: TrendingDown,
      summary: report.growth?.conclusion,
      metrics: matrics.growth,
      evidence: report.growth?.evidence,
      trend: deriveTrend(report.growth?.conclusion),
      status: hasInsightContent(report.growth?.conclusion) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
    },
    {
      id: "risk",
      title: "Risk Assessment",
      icon: AlertTriangle,
      summary: report.riskFactors?.length > 0 ? report.riskFactors.join(". ") : undefined,
      evidence: [],
      status: report.riskFactors?.length > 0 ? "available" as const : (loading ? "loading" as const : "available" as const),
      whyMatters: report.riskFactors?.length > 0 ? "Risk factors are derived from detected anomalies in financial trends, including revenue decline, margin compression, and leverage changes." : undefined,
    },
    {
      id: "recommendation",
      title: "Recommendation",
      icon: Lightbulb,
      summary: report.recommendation?.rationale,
      evidence: [],
      metrics: report.confidenceScore ? [{ label: "Confidence", value: `${Math.round(report.confidenceScore.score * 100)}%` }] : undefined,
      status: hasInsightContent(report.recommendation?.rationale) ? "available" as const : (loading ? "loading" as const : "unavailable" as const),
      confidence: report.confidenceScore?.score,
    },
  ] : [];

  return (
    <div className="p-4 sm:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 max-w-6xl mx-auto">
        {/* ── Left Sidebar (sticky on desktop) ──────────────────── */}
        <div className="lg:col-span-1 lg:sticky lg:top-0 lg:self-start space-y-4">
          {report && (
            <>
              <div>
                <h3 className={secLabel}>Executive Brief</h3>
                <ExecutiveBrief report={report} loading={loading && !report.executiveSummary} />
              </div>
              <div>
                <h3 className={secLabel}>Progress</h3>
                <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
              </div>
              {report && (
                <div>
                  <h3 className={secLabel}>Pipeline Metrics</h3>
                  <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Right Content ──────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-3">
          {/* Status indicator */}
          <div className="flex items-center gap-2 px-1 mb-1">
            <div className={cn(
              "size-2 rounded-full",
              isComplete ? "bg-emerald-400" : "bg-blue-400",
            )} />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
              {isComplete ? "Analysis Complete" : loading ? "Building Report..." : "Partial Data"}
            </span>
            {sections.length > 0 && (
              <span className="text-[10px] text-muted-foreground/30 font-mono ml-auto">
                {sections.filter(s => s.status === "available").length}/{sections.length} sections
              </span>
            )}
          </div>

          {/* Progress bar */}
          {loading && sections.length > 0 && (
            <div className="h-1 rounded-full bg-white/[0.04] overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-500/60 transition-all duration-700 ease-out"
                style={{ width: `${(sections.filter(s => s.status === "available").length / sections.length) * 100}%` }}
              />
            </div>
          )}

          {/* Section cards */}
          {sections.map((section) => {
            // Build whyMatters from the evidence data
            const why = section.evidence && section.evidence.length > 0
              ? section.evidence[0]?.data || `Supported by ${section.evidence.length} SEC citation${section.evidence.length > 1 ? "s" : ""}.`
              : section.whyMatters;
            return (
              <AnalysisCard
                key={section.id}
                title={section.title}
                icon={section.icon}
                status={section.status}
                summary={section.summary}
                metrics={section.metrics}
                evidence={section.evidence}
                trend={section.trend}
                confidence={section.confidence}
                whyMatters={why}
                cik={profile?.cik}
                ticker={selectedTicker ?? undefined}
                defaultOpen={section.status === "available"}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}
