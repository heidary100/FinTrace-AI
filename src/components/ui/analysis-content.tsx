"use client";

import { TrendingUp, DollarSign, Droplets, Scale, TrendingDown, AlertTriangle, Lightbulb } from "lucide-react";
import { AnalysisCard } from "@/components/ui/analysis-card";
import type { AgentReport, Evidence } from "@/agents/framework";

interface AnalysisContentProps {
  report: AgentReport | null;
  loading: boolean;
  isComplete: boolean;
  cik?: string;
  ticker?: string;
}

function hasContent(val: string | undefined | null): boolean {
  return (val?.length ?? 0) > 0;
}

function deriveTrend(conclusion: string | undefined): "up" | "down" | "flat" | undefined {
  if (!conclusion) return undefined;
  const lower = conclusion.toLowerCase();
  const up = ["increased", "grew", "rose", "expanded", "improved", "higher", "growth", "positive", "strong"].some((w) => lower.includes(w));
  const down = ["decreased", "declined", "fell", "dropped", "contracted", "deteriorated", "lower", "negative", "weak"].some((w) => lower.includes(w));
  if (up && !down) return "up";
  if (down && !up) return "down";
  return "flat";
}

function stat(has: boolean, loading: boolean): "available" | "loading" | "unavailable" {
  if (has) return "available";
  return loading ? "loading" : "unavailable";
}

/* ─── Staggered entrance — each card has its own animation-delay ──── */

const STAGGER = [
  "animation-delay-[100ms]",
  "animation-delay-[200ms]",
  "animation-delay-[300ms]",
  "animation-delay-[400ms]",
  "animation-delay-[500ms]",
  "animation-delay-[600ms]",
  "animation-delay-[700ms]",
];

/* ─── Card helpers to avoid repetition ─────────── */

function SectionCard({
  title, icon, status, summary, evidence, trend, whyMatters, confidence, metrics, cik, ticker, defaultOpen, delay,
}: {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  status: "available" | "loading" | "unavailable";
  summary?: string;
  evidence?: Evidence[];
  trend?: "up" | "down" | "flat";
  whyMatters?: string;
  confidence?: number;
  metrics?: { label: string; value: string }[];
  cik?: string;
  ticker?: string;
  defaultOpen?: boolean;
  delay: string;
}) {
  return (
    <div className={`animate-fade-in-up ${delay}`}>
      <AnalysisCard
        title={title} icon={icon} status={status} summary={summary}
        evidence={evidence} trend={trend} whyMatters={whyMatters}
        confidence={confidence} metrics={metrics} cik={cik} ticker={ticker}
        defaultOpen={defaultOpen}
      />
    </div>
  );
}

/* ─── Main export ────────────────────── */

export function AnalysisContent({ report, loading, isComplete, cik, ticker }: AnalysisContentProps) {
  // Count available sections independently
  const available = report
    ? [
        hasContent(report.revenueAnalysis?.conclusion),
        hasContent(report.profitability?.conclusion),
        hasContent(report.liquidity?.conclusion),
        hasContent(report.debtAnalysis?.conclusion),
        hasContent(report.growth?.conclusion),
        true, // risk always available
        hasContent(report.recommendation?.rationale),
      ].filter(Boolean).length
    : 0;
  const total = 7;

  const deriving = (val: string | undefined | null) => {
    const s = stat(hasContent(val), loading);
    return { status: s, open: s === "available", trend: deriveTrend(val ?? "") };
  };

  return (
    <div className="space-y-3">
      {/* Status bar with live count */}
      <div className="flex items-center gap-2 px-1 mb-1 animate-fade-in">
        <div className={`size-2 rounded-full ${isComplete ? "bg-emerald-400" : loading ? "bg-blue-400" : "bg-muted-foreground/30"}`} />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          {isComplete ? "Analysis Complete" : loading ? "Building Report..." : "Awaiting Data"}
        </span>
        <span className="text-[10px] text-muted-foreground/30 font-mono ml-auto">{available}/{total}</span>
      </div>

      {/* Progress bar */}
      {loading && (
        <div className="h-1 rounded-full bg-white/[0.04] overflow-hidden animate-fade-in">
          <div className="h-full rounded-full bg-blue-500/60 transition-all duration-700 ease-out" style={{ width: `${(available / total) * 100}%` }} />
        </div>
      )}

      {/* Cards — each independently transitions skeleton → content */}
      <SectionCard
        title="Revenue Analysis" icon={TrendingUp} delay={STAGGER[0]}
        {...deriving(report?.revenueAnalysis?.conclusion)}
        summary={report?.revenueAnalysis?.conclusion}
        evidence={report?.revenueAnalysis?.evidence}
        whyMatters={report?.revenueAnalysis?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
      />

      <SectionCard
        title="Profitability" icon={DollarSign} delay={STAGGER[1]}
        {...deriving(report?.profitability?.conclusion)}
        summary={report?.profitability?.conclusion}
        evidence={report?.profitability?.evidence}
        whyMatters={report?.profitability?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
      />

      <SectionCard
        title="Liquidity Assessment" icon={Droplets} delay={STAGGER[2]}
        {...deriving(report?.liquidity?.conclusion)}
        summary={report?.liquidity?.conclusion}
        evidence={report?.liquidity?.evidence}
        whyMatters={report?.liquidity?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
      />

      <SectionCard
        title="Debt Analysis" icon={Scale} delay={STAGGER[3]}
        {...deriving(report?.debtAnalysis?.conclusion)}
        summary={report?.debtAnalysis?.conclusion}
        evidence={report?.debtAnalysis?.evidence}
        whyMatters={report?.debtAnalysis?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
      />

      <SectionCard
        title="Growth Trajectory" icon={TrendingDown} delay={STAGGER[4]}
        {...deriving(report?.growth?.conclusion)}
        summary={report?.growth?.conclusion}
        evidence={report?.growth?.evidence}
        whyMatters={report?.growth?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
      />

      <SectionCard
        title="Risk Assessment" icon={AlertTriangle} delay={STAGGER[5]}
        status="available"
        summary={report?.riskFactors?.length ? report.riskFactors.join(". ") : "No risk factors identified."}
        evidence={[]}
        whyMatters="Risk factors are derived from detected anomalies in financial trends."
        cik={cik} ticker={ticker}
        defaultOpen={report?.riskFactors?.length ? true : false}
      />

      <SectionCard
        title="Recommendation" icon={Lightbulb} delay={STAGGER[6]}
        {...deriving(report?.recommendation?.rationale)}
        summary={report?.recommendation?.rationale}
        confidence={report?.confidenceScore?.score}
        metrics={report?.confidenceScore ? [{ label: "Confidence", value: `${Math.round(report.confidenceScore.score * 100)}%` }] : undefined}
        evidence={[]}
        cik={cik} ticker={ticker}
      />
    </div>
  );
}
