"use client";

import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { FileText, TrendingUp, AlertTriangle, Lightbulb, Gauge } from "lucide-react";
import type { AgentReport } from "@/agents/framework";

interface ExecutiveBriefProps {
  report: AgentReport;
}

const recConfig: Record<string, { label: string; variant: "success" | "warning" | "destructive" | "default" }> = {
  "strong-buy": { label: "STRONG BUY", variant: "success" },
  buy: { label: "BUY", variant: "success" },
  hold: { label: "HOLD", variant: "warning" },
  sell: { label: "SELL", variant: "destructive" },
  "strong-sell": { label: "STRONG SELL", variant: "destructive" },
};

function BriefCard({ icon: Icon, label, value, status }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; status?: "positive" | "negative" | "neutral" }) {
  return (
    <div className={cn(
      "rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 space-y-1",
      status === "positive" && "border-emerald-500/10",
      status === "negative" && "border-red-500/10",
    )}>
      <div className="flex items-center gap-1.5">
        <Icon className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">{label}</span>
      </div>
      <span className={cn(
        "text-xs font-semibold block",
        status === "positive" ? "text-emerald-400/80" :
        status === "negative" ? "text-red-400/80" :
        "text-foreground/80",
      )}>{value}</span>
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

function deriveHealthStatus(report: AgentReport): { label: string; status: "positive" | "negative" | "neutral" } {
  const margin = report.keyRatios?.netProfitMargin;
  const dte = report.keyRatios?.debtToEquity;
  if (margin && parseFloat(margin.value) > 10) return { label: "Strong", status: "positive" };
  if (dte && parseFloat(dte.value) > 200) return { label: "Concerning", status: "negative" };
  return { label: "Stable", status: "neutral" };
}

function deriveRevenueTrend(report: AgentReport): { label: string; status: "positive" | "negative" | "neutral" } {
  const rev = report.revenueAnalysis;
  if (!rev.conclusion) return { label: "N/A", status: "neutral" };
  const lower = rev.conclusion.toLowerCase();
  if (lower.includes("grow") || lower.includes("increas") || lower.includes("expand")) return { label: "Growing", status: "positive" };
  if (lower.includes("declin") || lower.includes("decreas") || lower.includes("shrunk")) return { label: "Declining", status: "negative" };
  return { label: "Stable", status: "neutral" };
}

function deriveRiskLevel(report: AgentReport): { label: string; status: "positive" | "negative" | "neutral" } {
  const count = report.riskFactors.length;
  if (count === 0) return { label: "Low", status: "positive" };
  if (count <= 3) return { label: "Moderate", status: "neutral" };
  return { label: "Elevated", status: "negative" };
}

export function ExecutiveBrief({ report }: ExecutiveBriefProps) {
  const rec = recConfig[report.recommendation.verdict] ?? recConfig.hold;
  const health = deriveHealthStatus(report);
  const revenue = deriveRevenueTrend(report);
  const risk = deriveRiskLevel(report);
  const citations = totalCitations(report);

  return (
    <div className="space-y-3 px-4 py-3">
      <div className="flex items-center gap-2">
        <Gauge className="size-3.5 text-muted-foreground/40" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Executive Brief
        </span>
        {citations > 0 && (
          <span className="text-[10px] text-muted-foreground/40 ml-auto">
            <FileText className="size-3 inline mr-0.5" />
            {citations} SEC citation{citations !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      <div className="grid grid-cols-5 gap-2">
        <BriefCard icon={BarChart3} label="Financial Health" value={health.label} status={health.status} />
        <BriefCard icon={TrendingUp} label="Revenue Trend" value={revenue.label} status={revenue.status} />
        <BriefCard icon={AlertTriangle} label="Risk Level" value={risk.label} status={risk.status} />
        <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2.5 space-y-1">
          <div className="flex items-center gap-1.5">
            <Lightbulb className="size-3 text-muted-foreground/40" />
            <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground/50">Recommendation</span>
          </div>
          <Badge variant={rec.variant} className="text-[10px] px-1.5 py-0">{rec.label}</Badge>
        </div>
        <BriefCard
          icon={Target}
          label="Confidence"
          value={`${Math.round(report.confidenceScore.score * 100)}%`}
          status={report.confidenceScore.score >= 0.7 ? "positive" : report.confidenceScore.score >= 0.4 ? "neutral" : "negative"}
        />
      </div>
    </div>
  );
}

function BarChart3({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <line x1="12" y1="20" x2="12" y2="10" />
      <line x1="18" y1="20" x2="18" y2="4" />
      <line x1="6" y1="20" x2="6" y2="16" />
    </svg>
  );
}

function Target({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6" />
      <circle cx="12" cy="12" r="2" />
    </svg>
  );
}
