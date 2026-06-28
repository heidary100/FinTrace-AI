"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  FileText, TrendingUp, AlertTriangle, Lightbulb, Gauge,
  DollarSign, Droplets, Timer, BarChart3,
} from "lucide-react";
import type { AgentReport } from "@/agents/framework";

interface ExecutiveBriefProps {
  report: AgentReport;
  totalDurationMs?: number;
}

const recConfig: Record<string, { label: string; variant: "success" | "warning" | "destructive" | "default" }> = {
  "strong-buy": { label: "STRONG BUY", variant: "success" },
  buy: { label: "BUY", variant: "success" },
  hold: { label: "HOLD", variant: "warning" },
  sell: { label: "SELL", variant: "destructive" },
  "strong-sell": { label: "STRONG SELL", variant: "destructive" },
};

type StatusTier = "strong" | "moderate" | "weak" | "neutral";

const tierConfig: Record<StatusTier, { border: string; bg: string; dot: string; text: string }> = {
  strong: { border: "border-emerald-500/15", bg: "bg-emerald-500/5", dot: "bg-emerald-400", text: "text-emerald-400/80" },
  moderate: { border: "border-amber-500/15", bg: "bg-amber-500/5", dot: "bg-amber-400", text: "text-amber-400/80" },
  weak: { border: "border-red-500/15", bg: "bg-red-500/5", dot: "bg-red-400", text: "text-red-400/80" },
  neutral: { border: "border-white/[0.04]", bg: "bg-white/[0.02]", dot: "bg-muted-foreground/20", text: "text-muted-foreground/50" },
};

function PremiumCard({
  icon: Icon,
  label,
  value,
  status = "neutral",
  subtitle,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string | React.ReactNode;
  status?: StatusTier;
  subtitle?: string;
}) {
  const cfg = tierConfig[status];
  return (
    <div className={cn("rounded-xl border px-3 py-2.5 sm:px-3.5 sm:py-3 space-y-2 transition-all duration-200 hover:bg-white/[0.04]", cfg.border, cfg.bg)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className="size-3.5 text-muted-foreground/40" />
          <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">{label}</span>
        </div>
        <span className={cn("size-2 rounded-full", cfg.dot)} />
      </div>
      <div className={cn("text-sm font-semibold tabular-nums", cfg.text)}>{value}</div>
      {subtitle && (
        <p className="text-[10px] text-muted-foreground/40 leading-relaxed">{subtitle}</p>
      )}
    </div>
  );
}

function totalCitations(report: AgentReport): number {
  const sections = [
    report.businessOverview,
    report.revenueAnalysis,
    report.profitability,
    report.liquidity,
    report.debtAnalysis,
    report.growth,
    ...report.strengths,
    ...report.weaknesses,
  ];
  return sections.reduce((sum, s) => sum + (s.evidence?.length ?? 0), 0);
}

function deriveHealthStatus(report: AgentReport): { label: string; status: StatusTier } {
  const margin = report.keyRatios?.netProfitMargin;
  const dte = report.keyRatios?.debtToEquity;
  if (margin && parseFloat(margin.value) > 10) return { label: "Strong", status: "strong" };
  if (margin && parseFloat(margin.value) > 5) return { label: "Stable", status: "moderate" };
  if (dte && parseFloat(dte.value) > 200) return { label: "Concerning", status: "weak" };
  if (margin) return { label: "Weak", status: "weak" };
  return { label: "N/A", status: "neutral" };
}

function deriveGrowth(report: AgentReport): { label: string; status: StatusTier } {
  const rev = report.revenueAnalysis.conclusion.toLowerCase();
  const gr = report.growth.conclusion.toLowerCase();
  const combined = `${rev} ${gr}`;
  if (combined.includes("grow") || combined.includes("increas") || combined.includes("expand") || combined.includes("cagr")) {
    return { label: "Growing", status: "strong" };
  }
  if (combined.includes("declin") || combined.includes("decreas") || combined.includes("contract")) {
    return { label: "Declining", status: "weak" };
  }
  if (combined.includes("stable") || combined.includes("flat")) {
    return { label: "Stable", status: "moderate" };
  }
  if (combined.length > 10) return { label: "Stable", status: "moderate" };
  return { label: "N/A", status: "neutral" };
}

function deriveProfitability(report: AgentReport): { label: string; status: StatusTier } {
  const margin = report.keyRatios?.netProfitMargin;
  if (margin) {
    const val = parseFloat(margin.value);
    if (val > 10) return { label: margin.value, status: "strong" };
    if (val > 5) return { label: margin.value, status: "moderate" };
    return { label: margin.value, status: "weak" };
  }
  const roe = report.keyRatios?.returnOnEquity;
  if (roe) {
    const val = parseFloat(roe.value);
    if (val > 15) return { label: roe.value, status: "strong" };
    if (val > 8) return { label: roe.value, status: "moderate" };
    return { label: roe.value, status: "weak" };
  }
  return { label: "N/A", status: "neutral" };
}

function deriveLiquidity(report: AgentReport): { label: string; status: StatusTier } {
  const ocf = report.keyRatios?.operatingCashFlowRatio;
  if (ocf) {
    const val = parseFloat(ocf.value);
    if (val > 0.5) return { label: ocf.value, status: "strong" };
    if (val > 0.2) return { label: ocf.value, status: "moderate" };
    return { label: ocf.value, status: "weak" };
  }
  const liq = report.liquidity.conclusion.toLowerCase();
  if (liq.includes("strong") || liq.includes("adequate")) return { label: "Adequate", status: "moderate" };
  if (liq.includes("weak") || liq.includes("concern")) return { label: "Weak", status: "weak" };
  return { label: "N/A", status: "neutral" };
}

function deriveRisk(report: AgentReport): { label: string; status: StatusTier } {
  const count = report.riskFactors.length;
  if (count === 0) return { label: "Low", status: "strong" };
  if (count <= 3) return { label: "Moderate", status: "moderate" };
  return { label: "Elevated", status: "weak" };
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

export function ExecutiveBrief({ report, totalDurationMs }: ExecutiveBriefProps) {
  const rec = recConfig[report.recommendation.verdict] ?? recConfig.hold;
  const health = deriveHealthStatus(report);
  const growth = deriveGrowth(report);
  const profitability = deriveProfitability(report);
  const liquidity = deriveLiquidity(report);
  const risk = deriveRisk(report);
  const citations = totalCitations(report);
  const confidenceScore = report.confidenceScore.score;

  const cards = [
    { icon: BarChart3, label: "Financial Health", value: health.label, status: health.status, subtitle: "Overall financial condition" },
    { icon: TrendingUp, label: "Growth", value: growth.label, status: growth.status, subtitle: "Revenue trajectory" },
    { icon: DollarSign, label: "Profitability", value: profitability.label, status: profitability.status, subtitle: "Net profit margin" },
    { icon: Droplets, label: "Liquidity", value: liquidity.label, status: liquidity.status, subtitle: "Cash flow coverage" },
    { icon: AlertTriangle, label: "Risk", value: risk.label, status: risk.status, subtitle: `${report.riskFactors.length} factor${report.riskFactors.length !== 1 ? "s" : ""} identified` },
    {
      icon: Lightbulb, label: "Recommendation",
      status: (rec.variant === "success" ? "strong" : rec.variant === "warning" ? "moderate" : "weak") as StatusTier,
      value: (
        <Badge variant={rec.variant} className="text-[10px] px-2 py-0.5 font-semibold tracking-wider">
          {rec.label}
        </Badge>
      ),
      subtitle: report.recommendation.rationale.length > 60
        ? `${report.recommendation.rationale.slice(0, 60)}...`
        : report.recommendation.rationale,
    },
    {
      icon: Gauge, label: "Confidence",
      value: `${Math.round(confidenceScore * 100)}%`,
      status: (confidenceScore >= 0.7 ? "strong" : confidenceScore >= 0.4 ? "moderate" : "weak") as StatusTier,
      subtitle: confidenceScore >= 0.7 ? "High data coverage" : confidenceScore >= 0.4 ? "Moderate coverage" : "Limited data",
    },
    {
      icon: FileText, label: "Evidence Count",
      value: String(citations),
      status: (citations > 10 ? "strong" : citations > 3 ? "moderate" : "weak") as StatusTier,
      subtitle: `${citations} SEC citation${citations !== 1 ? "s" : ""}`,
    },
    {
      icon: Timer, label: "Execution Time",
      value: totalDurationMs ? formatDuration(totalDurationMs) : "—",
      status: (totalDurationMs != null && totalDurationMs < 5000 ? "strong" : totalDurationMs != null && totalDurationMs < 15000 ? "moderate" : "neutral") as StatusTier,
      subtitle: "Total analysis duration",
    },
  ];

  return (
    <div className="space-y-3 px-4 py-3">
      <div className="flex items-center gap-2">
        <Gauge className="size-3.5 text-muted-foreground/40" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Executive Brief
        </span>
        <span className="text-[10px] text-muted-foreground/30 ml-auto">
          Aggregate metrics summary
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
        {cards.map((card) => (
          <PremiumCard key={card.label} {...card} />
        ))}
      </div>
    </div>
  );
}
