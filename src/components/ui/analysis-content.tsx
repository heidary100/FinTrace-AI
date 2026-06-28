"use client";

import { TrendingUp, DollarSign, Droplets, Scale, TrendingDown, AlertTriangle, Lightbulb } from "lucide-react";
import { AnalysisCard } from "@/components/ui/analysis-card";
import type { AgentReport } from "@/agents/framework";

interface AnalysisContentProps {
  report: AgentReport;
  loading: boolean;
  isComplete: boolean;
  cik?: string;
  ticker?: string;
}

function hasContent(val: string | undefined | null): boolean {
  return (val?.length ?? 0) > 0;
}

function deriveTrend(conclusion: string): "up" | "down" | "flat" | undefined {
  if (!conclusion) return undefined;
  const lower = conclusion.toLowerCase();
  const up = ["increased", "grew", "rose", "expanded", "improved", "higher", "growth", "positive", "strong"].some((w) => lower.includes(w));
  const down = ["decreased", "declined", "fell", "dropped", "contracted", "deteriorated", "lower", "negative", "weak"].some((w) => lower.includes(w));
  if (up && !down) return "up";
  if (down && !up) return "down";
  return "flat";
}

function stat(h: boolean, loading: boolean): "available" | "loading" | "unavailable" {
  if (h) return "available";
  return loading ? "loading" : "unavailable";
}

export function AnalysisContent({ report, loading, isComplete, cik, ticker }: AnalysisContentProps) {
  const available = ["revenue", "profitability", "liquidity", "debt", "growth", "risk", "recommendation"]
    .filter((id) => {
      switch (id) {
        case "revenue": return hasContent(report.revenueAnalysis?.conclusion);
        case "profitability": return hasContent(report.profitability?.conclusion);
        case "liquidity": return hasContent(report.liquidity?.conclusion);
        case "debt": return hasContent(report.debtAnalysis?.conclusion);
        case "growth": return hasContent(report.growth?.conclusion);
        case "risk": return true;
        case "recommendation": return hasContent(report.recommendation?.rationale);
        default: return false;
      }
    }).length;
  const total = 7;

  return (
    <div className="space-y-3">
      {/* Status bar */}
      <div className="flex items-center gap-2 px-1 mb-1">
        <div className={`size-2 rounded-full ${isComplete ? "bg-emerald-400" : "bg-blue-400"}`} />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          {isComplete ? "Analysis Complete" : loading ? "Building Report..." : "Partial Data"}
        </span>
        <span className="text-[10px] text-muted-foreground/30 font-mono ml-auto">{available}/{total}</span>
      </div>

      {loading && (
        <div className="h-1 rounded-full bg-white/[0.04] overflow-hidden">
          <div className="h-full rounded-full bg-blue-500/60 transition-all duration-700 ease-out" style={{ width: `${(available / total) * 100}%` }} />
        </div>
      )}

      {/* Revenue Analysis */}
      <AnalysisCard
        title="Revenue Analysis" icon={TrendingUp}
        status={stat(hasContent(report.revenueAnalysis?.conclusion), loading)}
        summary={report.revenueAnalysis?.conclusion}
        evidence={report.revenueAnalysis?.evidence}
        trend={deriveTrend(report.revenueAnalysis?.conclusion ?? "")}
        whyMatters={report.revenueAnalysis?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.revenueAnalysis?.conclusion ?? "")}
      />

      {/* Profitability */}
      <AnalysisCard
        title="Profitability" icon={DollarSign}
        status={stat(hasContent(report.profitability?.conclusion), loading)}
        summary={report.profitability?.conclusion}
        evidence={report.profitability?.evidence}
        trend={deriveTrend(report.profitability?.conclusion ?? "")}
        whyMatters={report.profitability?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.profitability?.conclusion ?? "")}
      />

      {/* Liquidity Assessment */}
      <AnalysisCard
        title="Liquidity Assessment" icon={Droplets}
        status={stat(hasContent(report.liquidity?.conclusion), loading)}
        summary={report.liquidity?.conclusion}
        evidence={report.liquidity?.evidence}
        trend={deriveTrend(report.liquidity?.conclusion ?? "")}
        whyMatters={report.liquidity?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.liquidity?.conclusion ?? "")}
      />

      {/* Debt Analysis */}
      <AnalysisCard
        title="Debt Analysis" icon={Scale}
        status={stat(hasContent(report.debtAnalysis?.conclusion), loading)}
        summary={report.debtAnalysis?.conclusion}
        evidence={report.debtAnalysis?.evidence}
        trend={deriveTrend(report.debtAnalysis?.conclusion ?? "")}
        whyMatters={report.debtAnalysis?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.debtAnalysis?.conclusion ?? "")}
      />

      {/* Growth Trajectory */}
      <AnalysisCard
        title="Growth Trajectory" icon={TrendingDown}
        status={stat(hasContent(report.growth?.conclusion), loading)}
        summary={report.growth?.conclusion}
        evidence={report.growth?.evidence}
        trend={deriveTrend(report.growth?.conclusion ?? "")}
        whyMatters={report.growth?.evidence?.[0]?.data}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.growth?.conclusion ?? "")}
      />

      {/* Risk Assessment — always available */}
      <AnalysisCard
        title="Risk Assessment" icon={AlertTriangle}
        status="available"
        summary={report.riskFactors?.length > 0 ? report.riskFactors.join(". ") : "No risk factors identified."}
        evidence={[]}
        whyMatters="Risk factors are derived from detected anomalies in financial trends."
        cik={cik} ticker={ticker}
        defaultOpen={report.riskFactors?.length > 0}
      />

      {/* Recommendation */}
      <AnalysisCard
        title="Recommendation" icon={Lightbulb}
        status={stat(hasContent(report.recommendation?.rationale), loading)}
        summary={report.recommendation?.rationale}
        confidence={report.confidenceScore?.score}
        metrics={report.confidenceScore ? [{ label: "Confidence", value: `${Math.round(report.confidenceScore.score * 100)}%` }] : undefined}
        evidence={[]}
        cik={cik} ticker={ticker}
        defaultOpen={hasContent(report.recommendation?.rationale ?? "")}
      />
    </div>
  );
}
