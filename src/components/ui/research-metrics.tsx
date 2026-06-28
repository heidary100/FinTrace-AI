"use client";

import {
  FileText, Database, Braces, BarChart3, Library, Timer, Gauge, GitBranch, Sigma,
} from "lucide-react";
import type { AgentReport } from "@/agents/framework";
import type { ActivityStep } from "@/types/agent-activity";

interface ResearchMetricsProps {
  report: AgentReport;
  steps?: ActivityStep[];
  totalDurationMs?: number;
}

interface StatProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  subtitle: string;
}

function StatCard({ icon: Icon, label, value, subtitle }: StatProps) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 space-y-1.5 hover:border-white/[0.1] transition-colors">
      <div className="flex items-center gap-1.5">
        <Icon className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">{label}</span>
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="text-lg font-semibold text-foreground/80 tabular-nums leading-none">{value}</span>
        <span className="text-[10px] text-muted-foreground/40 leading-none">{subtitle}</span>
      </div>
    </div>
  );
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function deriveEvaluationMetrics(report: AgentReport, steps?: ActivityStep[]) {
  const allEvidence = [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence ?? []),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence ?? []),
  ];

  const uniqueConcepts = new Set(allEvidence.filter((e) => e.concept).map((e) => e.concept));
  const uniqueFilings = new Set(
    allEvidence
      .filter((e) => e.accessionNumber || e.filingDate)
      .map((e) => `${e.filingType ?? ""}|${e.accessionNumber ?? e.filingDate ?? ""}`),
  );

  const factsWithValues = allEvidence.filter((e) => e.value != null && e.value !== "").length;
  const citations = allEvidence.length;
  const ratiosComputed = Object.keys(report.keyRatios).length;
  const confidence = report.confidenceScore.score;

  return {
    filingsAnalyzed: uniqueFilings.size > 0 ? uniqueFilings.size : (citations > 0 ? 1 : 0),
    conceptsExtracted: factsWithValues || citations,
    xbrlConceptsUsed: uniqueConcepts.size,
    factsProcessed: citations,
    ratiosComputed,
    citationsGenerated: citations,
    workflowSteps: steps?.length ?? 0,
    confidenceScore: confidence,
  };
}

export function ResearchMetrics({ report, steps, totalDurationMs }: ResearchMetricsProps) {
  const m = deriveEvaluationMetrics(report, steps);

  const stats: StatProps[] = [
    {
      icon: FileText,
      label: "Filings Analyzed",
      value: m.filingsAnalyzed,
      subtitle: m.filingsAnalyzed === 1 ? "10-K annual report" : `${m.filingsAnalyzed} filings`,
    },
    {
      icon: Database,
      label: "Concepts Extracted",
      value: m.conceptsExtracted,
      subtitle: "Financial data points",
    },
    {
      icon: Braces,
      label: "XBRL Concepts",
      value: m.xbrlConceptsUsed,
      subtitle: "Unique GAAP tags",
    },
    {
      icon: Sigma,
      label: "Facts Processed",
      value: m.factsProcessed,
      subtitle: "Accounting records",
    },
    {
      icon: BarChart3,
      label: "Ratios Computed",
      value: m.ratiosComputed,
      subtitle: "Financial metrics",
    },
    {
      icon: Library,
      label: "Citations",
      value: m.citationsGenerated,
      subtitle: "SEC references",
    },
    {
      icon: GitBranch,
      label: "Workflow Steps",
      value: m.workflowSteps,
      subtitle: m.workflowSteps === 1 ? "Pipeline stage" : "Pipeline stages",
    },
    {
      icon: Timer,
      label: "Duration",
      value: totalDurationMs ? formatDuration(totalDurationMs) : "—",
      subtitle: "Total execution",
    },
    {
      icon: Gauge,
      label: "Confidence",
      value: `${Math.round(m.confidenceScore * 100)}%`,
      subtitle: m.confidenceScore >= 0.7 ? "High coverage" : m.confidenceScore >= 0.4 ? "Moderate coverage" : "Limited data",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Sigma className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          System Performance Metrics
        </span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>
    </div>
  );
}
