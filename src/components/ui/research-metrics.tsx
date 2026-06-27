"use client";

import { FileText, Database, Braces, BarChart3, Lightbulb, Library, Timer, Gauge } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AgentReport } from "@/agents/framework";

interface ResearchMetricsProps {
  report: AgentReport;
  totalDurationMs?: number;
}

interface MetricCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | number;
  subtitle?: string;
}

function MetricCard({ icon: Icon, label, value, subtitle }: MetricCardProps) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 space-y-1">
      <div className="flex items-center gap-1.5">
        <Icon className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">{label}</span>
      </div>
      <span className="text-sm font-semibold text-foreground/80 tabular-nums">{value}</span>
      {subtitle && (
        <p className="text-[10px] text-muted-foreground/40">{subtitle}</p>
      )}
    </div>
  );
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

interface DerivedMetrics {
  filingsAnalyzed: number;
  financialFactsExtracted: number;
  xbrlConceptsUsed: number;
  ratiosCalculated: number;
  insightsGenerated: number;
  secCitations: number;
}

function deriveMetrics(report: AgentReport): DerivedMetrics {
  const allEvidence = [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...report.strengths.flatMap((s) => s.evidence ?? []),
    ...report.weaknesses.flatMap((w) => w.evidence ?? []),
  ];

  const uniqueConcepts = new Set(allEvidence.filter((e) => e.concept).map((e) => e.concept));
  const uniqueFilings = new Set(
    allEvidence
      .filter((e) => e.accessionNumber || e.filingDate)
      .map((e) => `${e.filingType ?? ""}|${e.accessionNumber ?? e.filingDate ?? ""}`),
  );

  const evidenceWithValues = allEvidence.filter((e) => e.value != null && e.value !== "").length;

  const sectionFields: string[] = [
    report.executiveSummary,
    report.companySnapshot,
    report.businessOverview.conclusion,
    report.revenueAnalysis.conclusion,
    report.profitability.conclusion,
    report.liquidity.conclusion,
    report.debtAnalysis.conclusion,
    report.growth.conclusion,
    ...report.strengths.map((s) => s.conclusion),
    ...report.weaknesses.map((w) => w.conclusion),
    ...report.riskFactors,
    report.recommendation.rationale,
  ];
  const nonEmptyInsights = sectionFields.filter((f) => f && f.length > 0).length;

  return {
    filingsAnalyzed: uniqueFilings.size > 0 ? uniqueFilings.size : Math.min(allEvidence.length, 1),
    financialFactsExtracted: evidenceWithValues || allEvidence.length,
    xbrlConceptsUsed: uniqueConcepts.size,
    ratiosCalculated: Object.keys(report.keyRatios).length,
    insightsGenerated: nonEmptyInsights,
    secCitations: allEvidence.length,
  };
}

export function ResearchMetrics({ report, totalDurationMs }: ResearchMetricsProps) {
  const m = deriveMetrics(report);
  const confidence = report.confidenceScore.score;

  const metrics: MetricCardProps[] = [
    {
      icon: FileText,
      label: "Filings Analyzed",
      value: m.filingsAnalyzed,
      subtitle: m.filingsAnalyzed === 1 ? "10-K annual report" : `${m.filingsAnalyzed} filings`,
    },
    {
      icon: Database,
      label: "Facts Extracted",
      value: m.financialFactsExtracted,
      subtitle: "Individual data points",
    },
    {
      icon: Braces,
      label: "XBRL Concepts",
      value: m.xbrlConceptsUsed,
      subtitle: "Unique GAAP tags",
    },
    {
      icon: BarChart3,
      label: "Ratios",
      value: m.ratiosCalculated,
      subtitle: "Financial metrics",
    },
    {
      icon: Lightbulb,
      label: "Insights",
      value: m.insightsGenerated,
      subtitle: "Analysis sections",
    },
    {
      icon: Library,
      label: "Citations",
      value: m.secCitations,
      subtitle: "SEC references",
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
      value: `${Math.round(confidence * 100)}%`,
      subtitle: confidence >= 0.7 ? "High data coverage" : confidence >= 0.4 ? "Moderate coverage" : "Limited data",
    },
  ];

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <BarChart3 className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Research Metrics
        </span>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {metrics.map((m) => (
          <MetricCard key={m.label} {...m} />
        ))}
      </div>
    </div>
  );
}
