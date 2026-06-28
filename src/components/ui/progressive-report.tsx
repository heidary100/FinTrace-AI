"use client";

import { useEffect, useState, useRef } from "react";
import {
  FileText, TrendingUp, DollarSign, Droplets, Scale, TrendingDown,
  AlertTriangle, Lightbulb, BarChart3, Check, Loader2, ChevronDown, ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { AgentReport, Insight } from "@/agents/framework";

interface ProgressiveReportProps {
  report: AgentReport | null;
  loading: boolean;
  error: string | null;
  totalDurationMs: number;
}

/* ─── Section definitions ──────────────────── */

interface SectionDef {
  id: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  checkContent: (report: AgentReport) => boolean;
  render: (report: AgentReport) => React.ReactNode;
  priority: number;
}

/* ─── Sub-components ───────────────────────── */

function SectionSkeleton({ delay }: { delay: string }) {
  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 space-y-3 animate-skeleton" style={{ animationDelay: delay }}>
      <div className="flex items-center gap-2">
        <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
        <div className="h-3 w-28 rounded animate-skeleton bg-white/[0.06]" />
      </div>
      <div className="space-y-2 pl-6">
        <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "95%" }} />
        <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "70%" }} />
      </div>
    </div>
  );
}

function SectionCard({
  section,
  report,
  delay,
}: {
  section: SectionDef;
  report: AgentReport;
  delay: number;
}) {
  const [entered, setEntered] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const hasContent = section.checkContent(report);
  const Icon = section.icon;
  const prevContent = useRef(hasContent);

  useEffect(() => {
    if (hasContent && !prevContent.current) {
      const timer = setTimeout(() => setEntered(true), delay * 150);
      prevContent.current = true;
      return () => clearTimeout(timer);
    }
    if (hasContent) {
      setEntered(true);
    }
  }, [hasContent, delay]);

  if (!entered) {
    return <SectionSkeleton delay={`${delay * 150}ms`} />;
  }

  return (
    <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/[0.02] overflow-hidden transition-[border-color,background-color] duration-500 animate-fade-in-up">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="flex size-7 items-center justify-center rounded-md bg-emerald-500/10 ring-1 ring-emerald-500/20">
            <Check className="size-3.5 text-emerald-400" />
          </div>
          <Icon className="size-4 text-emerald-400/60" />
          <span className="text-sm font-semibold text-emerald-400/90">{section.title}</span>
        </div>
        <Badge variant="success" className="text-[9px] px-1.5 py-0">Ready</Badge>
      </div>

      {/* Content */}
      <div className="px-4 pb-4 border-t border-emerald-500/[0.06] pt-3">
        {section.render(report)}
      </div>
    </div>
  );
}

/* ─── Build sections ───────────────────────── */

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

function hasInsightContent(insight: Insight): boolean {
  return (insight?.conclusion?.length ?? 0) > 0 || (insight?.evidence?.length ?? 0) > 0;
}

function renderInsightSection(title: string, conclusion: string, trend?: "up" | "down" | "flat") {
  return (
    <div className="space-y-2">
      <p className="text-[13px] text-foreground/70 leading-relaxed">
        {conclusion}
      </p>
      {trend && (
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground/40 uppercase tracking-wider">Trend:</span>
          {trend === "up" ? (
            <span className="flex items-center gap-1 text-[11px] text-emerald-400/70">
              <TrendingUp className="size-3" /> Positive
            </span>
          ) : trend === "down" ? (
            <span className="flex items-center gap-1 text-[11px] text-red-400/70">
              <TrendingDown className="size-3" /> Negative
            </span>
          ) : (
            <span className="text-[11px] text-muted-foreground/50">Stable</span>
          )}
        </div>
      )}
    </div>
  );
}

function buildSections(report: AgentReport): SectionDef[] {
  return [
    {
      id: "executive-summary",
      icon: FileText,
      title: "Executive Summary",
      priority: 0,
      checkContent: (r) => (r.executiveSummary?.length ?? 0) > 10,
      render: (r) => (
        <div className="space-y-3">
          <p className="text-[13px] text-foreground/70 leading-relaxed">{r.executiveSummary}</p>
          {r.companySnapshot && r.companySnapshot.length > 10 && (
            <p className="text-[12px] text-muted-foreground/50 leading-relaxed italic">
              {r.companySnapshot}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "revenue-analysis",
      icon: TrendingUp,
      title: "Revenue Analysis",
      priority: 1,
      checkContent: (r) => hasInsightContent(r.revenueAnalysis),
      render: (r) => renderInsightSection("Revenue", r.revenueAnalysis.conclusion, deriveTrend(r.revenueAnalysis.conclusion)),
    },
    {
      id: "profitability",
      icon: DollarSign,
      title: "Profitability",
      priority: 2,
      checkContent: (r) => hasInsightContent(r.profitability),
      render: (r) => renderInsightSection("Profitability", r.profitability.conclusion, deriveTrend(r.profitability.conclusion)),
    },
    {
      id: "liquidity",
      icon: Droplets,
      title: "Liquidity Assessment",
      priority: 3,
      checkContent: (r) => hasInsightContent(r.liquidity),
      render: (r) => renderInsightSection("Liquidity", r.liquidity.conclusion, deriveTrend(r.liquidity.conclusion)),
    },
    {
      id: "debt-analysis",
      icon: Scale,
      title: "Debt Analysis",
      priority: 4,
      checkContent: (r) => hasInsightContent(r.debtAnalysis),
      render: (r) => renderInsightSection("Debt", r.debtAnalysis.conclusion, deriveTrend(r.debtAnalysis.conclusion)),
    },
    {
      id: "growth",
      icon: TrendingDown,
      title: "Growth Trajectory",
      priority: 5,
      checkContent: (r) => hasInsightContent(r.growth),
      render: (r) => renderInsightSection("Growth", r.growth.conclusion, deriveTrend(r.growth.conclusion)),
    },
    {
      id: "risk-factors",
      icon: AlertTriangle,
      title: "Risk Assessment",
      priority: 6,
      checkContent: (r) => (r.riskFactors?.length ?? 0) > 0,
      render: (r) => (
        <div className="space-y-2">
          {r.riskFactors.map((factor, i) => (
            <div key={i} className="flex items-start gap-2 text-[12px]">
              <AlertTriangle className="size-3 text-amber-400/60 mt-0.5 shrink-0" />
              <span className="text-foreground/60 leading-relaxed">{factor}</span>
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "recommendation",
      icon: Lightbulb,
      title: "Recommendation",
      priority: 7,
      checkContent: (r) => (r.recommendation?.rationale?.length ?? 0) > 0,
      render: (r) => {
        const verdictLabels: Record<string, string> = {
          "strong-buy": "STRONG BUY",
          buy: "BUY",
          hold: "HOLD",
          sell: "SELL",
          "strong-sell": "STRONG SELL",
        };
        const label = verdictLabels[r.recommendation.verdict] ?? r.recommendation.verdict.toUpperCase();
        const isPositive = ["strong-buy", "buy"].includes(r.recommendation.verdict);
        return (
          <div className="space-y-3">
            <Badge variant={isPositive ? "success" : r.recommendation.verdict === "hold" ? "outline" : "destructive"} className="text-[10px] px-2 py-0.5 font-semibold">
              {label}
            </Badge>
            <p className="text-[13px] text-foreground/70 leading-relaxed">{r.recommendation.rationale}</p>
          </div>
        );
      },
    },
  ];
}

/* ─── Main component ───────────────────────── */

export function ProgressiveReport({ report, loading, error, totalDurationMs }: ProgressiveReportProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="size-12 rounded-full border border-red-500/10 bg-red-500/5 flex items-center justify-center mb-4">
          <AlertTriangle className="size-5 text-red-400/60" />
        </div>
        <p className="text-sm text-red-400/70">{error}</p>
        <p className="text-xs text-muted-foreground/30 mt-1">The analysis pipeline encountered an error. Try selecting another company.</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center py-20">
        <div className="size-10 animate-spin rounded-full border-2 border-primary/20 border-t-primary/60 mx-auto mb-4" />
        <p className="text-sm text-muted-foreground/50">Initialising analysis pipeline...</p>
        <p className="text-xs text-muted-foreground/30 mt-1">Connecting to SEC EDGAR and preparing data extraction.</p>
      </div>
    );
  }

  const sections = buildSections(report);
  const completedCount = sections.filter((s) => s.checkContent(report)).length;
  const allDone = completedCount === sections.length && !loading;

  return (
    <div className="space-y-6">
      {/* Status bar */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          {loading ? (
            <Loader2 className="size-3.5 text-blue-400 animate-spin" />
          ) : allDone ? (
            <Check className="size-3.5 text-emerald-400" />
          ) : null}
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            {allDone ? "Analysis Complete" : loading ? "Building Report" : "Report Ready"}
          </span>
        </div>
        <span className="text-[10px] text-muted-foreground/40 font-mono">
          {completedCount}/{sections.length} sections
        </span>
      </div>

      {/* Progress bar */}
      {!allDone && (
        <div className="h-1 w-full rounded-full bg-white/[0.04] overflow-hidden">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-700 ease-out",
              loading ? "bg-blue-500/60" : "bg-emerald-500/60",
            )}
            style={{ width: `${(completedCount / sections.length) * 100}%` }}
          />
        </div>
      )}

      {/* Section cards */}
      <div className="space-y-3">
        {sections.map((section, i) => {
          const hasContent = section.checkContent(report);
          return (
            <div key={section.id}>
              {hasContent || completedCount > 0 ? (
                <SectionCard
                  section={section}
                  report={report}
                  delay={i}
                />
              ) : (
                <SectionSkeleton delay={`${i *110}ms`} />
              )}
            </div>
          );
        })}
      </div>

      {/* Done indicator */}
      {allDone && (
        <div className="rounded-xl border border-emerald-500/15 bg-emerald-500/[0.03] px-4 py-3 flex items-center gap-3">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-500/15">
            <Check className="size-4 text-emerald-400" />
          </div>
          <div className="min-w-0">
            <span className="text-sm font-semibold text-emerald-400/90">Analysis complete</span>
            <p className="text-[11px] text-muted-foreground/40">
              All {sections.length} sections generated with SEC evidence citations. Switch tabs to explore evidence, methodology, and research metrics.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
