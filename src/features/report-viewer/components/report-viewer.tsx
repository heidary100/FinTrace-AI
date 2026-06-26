"use client";

import {
  Building2,
  FileText,
  TrendingUp,
  DollarSign,
  Droplets,
  Scale,
  TrendingDown,
  BarChart3,
  AlertTriangle,
  Zap,
  Frown,
  Lightbulb,
  Target,
  Gauge,
  Library,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import type { AgentReport, Insight, Evidence } from "@/agents/framework";

function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-2 animate-shimmer bg-gradient-to-r from-muted/50 via-muted/30 to-muted/50 bg-[length:200%_100%] rounded-lg p-4">
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3 rounded bg-muted/60" style={{ width: `${60 + ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

function hasInsight(i: Insight): boolean {
  return i.conclusion.length > 0;
}

const recConfig: Record<string, { label: string; classes: string }> = {
  "strong-buy": { label: "STRONG BUY", classes: "bg-emerald-500/20 text-emerald-300 ring-emerald-500/40" },
  buy: { label: "BUY", classes: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30" },
  hold: { label: "HOLD", classes: "bg-amber-500/15 text-amber-400 ring-amber-500/30" },
  sell: { label: "SELL", classes: "bg-red-500/15 text-red-400 ring-red-500/30" },
  "strong-sell": { label: "STRONG SELL", classes: "bg-red-500/20 text-red-300 ring-red-500/40" },
};

const scoreColor = (score: number) => {
  if (score >= 0.7) return "text-emerald-400";
  if (score >= 0.4) return "text-amber-400";
  return "text-red-400";
};

function EvidenceList({ evidence }: { evidence: Evidence[] }) {
  if (!evidence?.length) return null;
  return (
    <div className="mt-3 space-y-2 border-t border-border/50 pt-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Evidence</span>
      {evidence.map((e, i) => (
        <div key={i} className="text-xs space-y-1 rounded-md bg-muted/50 p-3">
          <div className="flex gap-1.5">
            <span className="font-semibold shrink-0 text-muted-foreground">Source:</span>
            <span>{e.source}</span>
          </div>
          <div className="flex gap-1.5">
            <span className="font-semibold shrink-0 text-muted-foreground">Data:</span>
            <span className="font-mono">{e.data}</span>
          </div>
          <div className="flex gap-1.5">
            <span className="font-semibold shrink-0 text-muted-foreground">Calculation:</span>
            <span className="font-mono">{e.calculation}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function InsightCard({
  icon: Icon,
  title,
  insight,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  insight: Insight;
}) {
  const loaded = hasInsight(insight);
  return (
    <Card className={cn(loaded && "animate-fade-in")}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Icon className="size-4 text-muted-foreground" />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {loaded ? (
          <>
            <p className="text-sm leading-relaxed">{insight.conclusion}</p>
            <EvidenceList evidence={insight.evidence} />
          </>
        ) : (
          <Skeleton lines={3} />
        )}
      </CardContent>
    </Card>
  );
}

function RatioRow({ label, value, interp }: { label: string; value: string; interp: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2 border-b border-border/50 last:border-0">
      <span className="text-sm font-medium">{label}</span>
      <div className="text-right">
        <span className="text-sm font-mono font-semibold">{value}</span>
        <span className="block text-xs text-muted-foreground">{interp}</span>
      </div>
    </div>
  );
}

function StrengthWeaknessList({
  items,
  variant,
}: {
  items: Insight[];
  variant: "strength" | "weakness";
}) {
  const colors = variant === "strength"
    ? { dot: "bg-emerald-500", border: "border-emerald-500/20" }
    : { dot: "bg-red-500", border: "border-red-500/20" };

  if (!items.length) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground italic">
            No {variant}s were identified from the available data.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className={cn("rounded-lg border p-4", colors.border)}>
          <div className="flex items-start gap-2">
            <span className={cn("mt-1.5 size-1.5 shrink-0 rounded-full", colors.dot)} />
            <div className="min-w-0 flex-1">
              <p className="text-sm">{item.conclusion}</p>
              <EvidenceList evidence={item.evidence} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function ReportViewer({ ticker, report }: { ticker: string; report: AgentReport }) {
  const rec = recConfig[report.recommendation.verdict] ?? recConfig.hold;
  const confidenceScore = report.confidenceScore.score;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="text-xl">
                {report.ticker ?? ticker.toUpperCase()} — Financial Analysis Report
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {report.company}
                {report.filingDate !== "Unknown" && (
                  <span className="ml-3">· Filing date: {report.filingDate}</span>
                )}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn("text-xs font-semibold tracking-widest uppercase rounded-full px-3 py-1 ring-1", rec.classes)}>
                {rec.label}
              </span>
              <div className={cn("text-sm font-semibold", scoreColor(confidenceScore))}>
                {Math.round(confidenceScore * 100)}% confidence
              </div>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Company Snapshot + Executive Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building2 className="size-4 text-muted-foreground" />
              Company Snapshot
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.companySnapshot ? (
              <p className="text-sm leading-relaxed animate-fade-in">{report.companySnapshot}</p>
            ) : (
              <Skeleton lines={4} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="size-4 text-muted-foreground" />
              Executive Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.executiveSummary ? (
              <p className="text-sm leading-relaxed animate-fade-in">{report.executiveSummary}</p>
            ) : (
              <Skeleton lines={3} />
            )}
          </CardContent>
        </Card>
      </div>

      {/* Analysis Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <InsightCard icon={TrendingUp} title="Revenue Analysis" insight={report.revenueAnalysis} />
        <InsightCard icon={DollarSign} title="Profitability" insight={report.profitability} />
        <InsightCard icon={Droplets} title="Liquidity" insight={report.liquidity} />
        <InsightCard icon={Scale} title="Debt Analysis" insight={report.debtAnalysis} />
        <InsightCard icon={TrendingDown} title="Growth" insight={report.growth} />

        {/* Business Overview — full width */}
        <div className="lg:col-span-2">
          <InsightCard icon={BarChart3} title="Business Overview" insight={report.businessOverview} />
        </div>
      </div>

      {/* Risk Factors */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="size-4 text-muted-foreground" />
            Risk Factors
          </CardTitle>
        </CardHeader>
        <CardContent>
          {report.riskFactors.length > 0 ? (
            <ul className="space-y-1.5 animate-fade-in">
              {report.riskFactors.map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{r}</span>
                </li>
              ))}
            </ul>
          ) : report.executiveSummary ? (
            <p className="text-sm text-muted-foreground italic">No risk factors were identified.</p>
          ) : (
            <Skeleton lines={4} />
          )}
        </CardContent>
      </Card>

      {/* Key Ratios */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Gauge className="size-4 text-muted-foreground" />
            Key Financial Ratios
          </CardTitle>
        </CardHeader>
        <CardContent>
          {Object.keys(report.keyRatios).length > 0 ? (
            <div className="animate-fade-in">
              {Object.entries(report.keyRatios).map(([key, ratio]) => (
                <RatioRow key={key} label={key} value={ratio.value} interp={ratio.interpretation} />
              ))}
            </div>
          ) : report.executiveSummary ? (
            <p className="text-sm text-muted-foreground italic">
              No ratio data was extracted from the filing.
            </p>
          ) : (
            <Skeleton lines={3} />
          )}
        </CardContent>
      </Card>

      {/* Strengths + Weaknesses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="size-4 text-muted-foreground" />
              Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            {report.strengths.length > 0 ? (
              <div className="animate-fade-in">
                <StrengthWeaknessList items={report.strengths} variant="strength" />
              </div>
            ) : report.executiveSummary ? (
              <StrengthWeaknessList items={[]} variant="strength" />
            ) : (
              <Skeleton lines={4} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Frown className="size-4 text-muted-foreground" />
              Weaknesses
            </CardTitle>
          </CardHeader>
          <CardContent>
            <StrengthWeaknessList items={report.weaknesses} variant="weakness" />
          </CardContent>
        </Card>
      </div>

      {/* Recommendation + Confidence */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="size-4 text-muted-foreground" />
              Recommendation
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-3">
              <span className={cn("text-sm font-bold tracking-widest uppercase rounded-md px-3 py-1.5 ring-1", rec.classes)}>
                {rec.label}
              </span>
            </div>
            <p className="text-sm leading-relaxed">{report.recommendation.rationale}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="size-4 text-muted-foreground" />
              Confidence Score
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Confidence</span>
                <span className={cn("font-semibold tabular-nums", scoreColor(confidenceScore))}>
                  {Math.round(confidenceScore * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-all",
                    confidenceScore >= 0.7 ? "bg-emerald-500" : confidenceScore >= 0.4 ? "bg-amber-500" : "bg-red-500",
                  )}
                  style={{ width: `${confidenceScore * 100}%` }}
                />
              </div>
            </div>
            <p className="text-sm leading-relaxed">{report.confidenceScore.reasoning}</p>
          </CardContent>
        </Card>
      </div>

      {/* Evidence Library */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Library className="size-4 text-muted-foreground" />
            Evidence Summary
          </CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const allInsights: [string, Insight][] = [
              ["Business Overview", report.businessOverview],
              ["Revenue Analysis", report.revenueAnalysis],
              ["Profitability", report.profitability],
              ["Liquidity", report.liquidity],
              ["Debt Analysis", report.debtAnalysis],
              ["Growth", report.growth],
              ...report.strengths.map((s, i) => [`Strength ${i + 1}`, s] as [string, Insight]),
              ...report.weaknesses.map((w, i) => [`Weakness ${i + 1}`, w] as [string, Insight]),
            ];

            const withEvidence = allInsights.filter(([, i]) => i.evidence?.length > 0);
            const missingEvidence = allInsights.filter(([, i]) => !i.evidence?.length);

            return (
              <div className="space-y-6">
                {withEvidence.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Sections with evidence ({withEvidence.length})
                    </span>
                    <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {withEvidence.map(([label, insight]) => (
                        <div key={label} className="rounded-md bg-muted/50 p-3 text-xs space-y-1.5">
                          <span className="font-semibold">{label}</span>
                          <EvidenceList evidence={insight.evidence} />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {missingEvidence.length > 0 && (
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Sections without evidence ({missingEvidence.length})
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {missingEvidence.map(([label]) => (
                        <span key={label} className="rounded-md bg-muted/30 px-2 py-1 text-xs text-muted-foreground">
                          {label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </CardContent>
      </Card>
    </div>
  );
}
