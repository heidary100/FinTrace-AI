"use client";

import { Building2, Gauge, FileText, Timer, MapPin, BadgeDollarSign, Layers, BriefcaseBusiness } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import { FinancialHealthSummary } from "@/components/ui/financial-health-summary";
import type { AgentReport } from "@/agents/framework";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";

interface SidebarProps {
  report: AgentReport | null;
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  loading: boolean;
  totalDurationMs: number;
  profile: CompanyProfile | null;
  selectedTicker: string | null;
}

/* ─── Helpers ────────────────────────────────── */

function getAllEvidence(report: AgentReport): { concept?: string; value?: string }[] {
  const sections = [
    report.businessOverview, report.revenueAnalysis, report.profitability,
    report.liquidity, report.debtAnalysis, report.growth,
    ...(report.strengths ?? []), ...(report.weaknesses ?? []),
  ];
  return sections.flatMap((s) => s?.evidence ?? []);
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

/* ─── Mini stat pill ──────────────────────────── */

function StatPill({ icon: Icon, label, value, accent }: { icon: React.ComponentType<{ className?: string }>; label: string; value: string; accent?: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2 border border-white/[0.04]">
      <Icon className="size-3.5 text-muted-foreground/40 shrink-0" />
      <div className="min-w-0">
        <span className="text-[9px] block text-muted-foreground/40 uppercase tracking-wider">{label}</span>
        <span className={cn("text-[12px] font-semibold font-mono tabular-nums", accent ?? "text-foreground/80")}>{value}</span>
      </div>
    </div>
  );
}

function StatPillSkeleton() {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-white/[0.03] px-3 py-2 border border-white/[0.04]">
      <div className="size-3.5 rounded animate-skeleton bg-white/[0.06]" />
      <div className="min-w-0 space-y-1">
        <div className="h-2 w-12 rounded animate-skeleton bg-white/[0.06]" />
        <div className="h-2.5 w-16 rounded animate-skeleton bg-white/[0.06]" />
      </div>
    </div>
  );
}

/* ─── Main export ────────────────────────────── */

const secLabel = "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

export function Sidebar({ report, steps, invocations, loading, totalDurationMs, profile, selectedTicker }: SidebarProps) {
  const evidence = report ? getAllEvidence(report) : [];
  const evidenceCount = evidence.length;
  const confidenceScore = report?.confidenceScore?.score ?? 0;

  return (
    <div className="space-y-5">
      {/* ── Company Snapshot ──────────────────────────────── */}
      <div>
        <h3 className={secLabel}>Company</h3>
        {profile ? (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 space-y-2.5">
            <div className="flex items-center gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.08] overflow-hidden">
                {profile.logo ? (
                  <img src={profile.logo} alt="" className="size-full object-contain p-1.5" onError={(e) => { e.currentTarget.style.display = "none"; }} />
                ) : (
                  <Building2 className="size-5 text-muted-foreground/50" />
                )}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-sm font-semibold text-foreground/80 truncate">{profile.companyName}</span>
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-mono">{selectedTicker ?? ""}</Badge>
                </div>
                <p className="text-[10px] text-muted-foreground/50 mt-0.5">
                  {profile.exchange} · {profile.sector !== "Refer to latest 10-K filing" ? profile.sector : ""}
                  {profile.industry && profile.industry !== "Refer to latest 10-K filing" ? ` · ${profile.industry}` : ""}
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {profile.marketCap && profile.marketCap !== "N/A" && (
                <div className="text-[10px] text-muted-foreground/50">
                  <span className="block text-muted-foreground/30 uppercase tracking-wider text-[8px]">Market Cap</span>
                  <span className="font-mono text-foreground/70">{profile.marketCap}</span>
                </div>
              )}
              {profile.headquarters && profile.headquarters !== "N/A" && (
                <div className="text-[10px] text-muted-foreground/50">
                  <span className="block text-muted-foreground/30 uppercase tracking-wider text-[8px]">HQ</span>
                  <span className="font-mono text-foreground/70 truncate">{profile.headquarters}</span>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3 space-y-2.5 animate-skeleton">
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-lg animate-skeleton bg-white/[0.06]" />
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="h-3 w-28 rounded animate-skeleton bg-white/[0.06]" />
                <div className="h-2 w-20 rounded animate-skeleton bg-white/[0.06]" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="h-5 rounded animate-skeleton bg-white/[0.06]" />
              <div className="h-5 rounded animate-skeleton bg-white/[0.06]" />
            </div>
          </div>
        )}
      </div>

      {/* ── Financial Health ─────────────────────────────── */}
      {report && (
        <div>
          <h3 className={secLabel}>Financial Health</h3>
          <FinancialHealthSummary report={report} />
        </div>
      )}

      {/* ── Executive Brief ──────────────────────────────── */}
      <div>
        <h3 className={secLabel}>Executive Brief</h3>
        <ExecutiveBrief
          report={report ?? {
            company: "", ticker: "", filingDate: "",
            companySnapshot: "", executiveSummary: "",
            businessOverview: { conclusion: "", evidence: [] },
            revenueAnalysis: { conclusion: "", evidence: [] },
            profitability: { conclusion: "", evidence: [] },
            liquidity: { conclusion: "", evidence: [] },
            debtAnalysis: { conclusion: "", evidence: [] },
            growth: { conclusion: "", evidence: [] },
            riskFactors: [], keyRatios: {},
            strengths: [], weaknesses: [],
            recommendation: { verdict: "hold", rationale: "" },
            confidenceScore: { score: 0, reasoning: "" },
          }}
          loading={!report || loading}
        />
      </div>

      {/* ── Mission Timeline ─────────────────────────────── */}
      <div>
        <h3 className={secLabel}>Progress</h3>
        <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
      </div>

      {/* ── Stats Row ────────────────────────────────────── */}
      <div>
        <h3 className={secLabel}>Analysis Stats</h3>
        <div className="grid grid-cols-2 gap-2">
          {report ? (
            <StatPill icon={Gauge} label="Confidence" value={`${Math.round(confidenceScore * 100)}%`}
              accent={confidenceScore >= 0.7 ? "text-emerald-400" : confidenceScore >= 0.4 ? "text-amber-400" : "text-red-400"} />
          ) : <StatPillSkeleton />}
          {report ? (
            <StatPill icon={FileText} label="Citations" value={String(evidenceCount)} />
          ) : <StatPillSkeleton />}
          {totalDurationMs > 0 ? (
            <StatPill icon={Timer} label="Duration" value={formatDuration(totalDurationMs)} />
          ) : loading ? <StatPillSkeleton /> : null}
        </div>
      </div>

      {/* ── Pipeline Metrics ─────────────────────────────── */}
      {report && (
        <div>
          <h3 className={secLabel}>Pipeline Metrics</h3>
          <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
        </div>
      )}
    </div>
  );
}
