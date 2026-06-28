"use client";

import { useRef, useEffect, useCallback } from "react";
import { useState } from "react";
import {
  Building2, Calendar, X, Check, Loader2,
} from "lucide-react";
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CompanyProfileCard } from "@/features/company-profile/components/company-profile-card";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import { EvidenceExplorer } from "@/components/ui/evidence-explorer";
import { ConfidenceAssessment } from "@/components/ui/confidence-assessment";
import { AnalysisProvenance } from "@/components/ui/analysis-provenance";
import { MethodologyPanel } from "@/components/ui/methodology-panel";
import { ProgressiveReport } from "@/components/ui/progressive-report";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { AgentReport, Evidence } from "@/agents/framework";
import type { CompanyProfile } from "@/services/company-profile";

interface FinancialIntelligenceWorkspaceProps {
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  loading: boolean;
  report: AgentReport | null;
  profile: CompanyProfile | null;
  selectedTicker: string | null;
  totalDurationMs: number;
  error: string | null;
  onClose: () => void;
}

function getAllEvidence(report: AgentReport): Evidence[] {
  return [
    ...report.businessOverview.evidence,
    ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence,
    ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence,
    ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence),
  ];
}

function countTotalEvidence(report: AgentReport | null): number {
  if (!report) return 0;
  return getAllEvidence(report).length;
}

function formatDurationShort(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const TAB_VALUES = ["overview", "analysis", "evidence", "metrics", "methodology", "provenance"] as const;
type TabValue = (typeof TAB_VALUES)[number];

export function FinancialIntelligenceWorkspace({
  steps, invocations, loading, report, profile, selectedTicker, totalDurationMs, error, onClose,
}: FinancialIntelligenceWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabValue>("overview");
  const allEvidence = report ? getAllEvidence(report) : [];
  const evidenceCount = allEvidence.length;

  const scrollPositions = useRef<Record<string, number>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const handleScroll = () => { scrollPositions.current[activeTab] = container.scrollTop; };
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [activeTab]);

  const handleTabChange = useCallback((value: string) => {
    if (scrollContainerRef.current) {
      scrollPositions.current[activeTab] = scrollContainerRef.current.scrollTop;
    }
    const newTab = value as TabValue;
    setActiveTab(newTab);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollPositions.current[newTab] ?? 0;
        }
      });
    });
  }, [activeTab]);

  const secLabel = "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

  return (
    <div className="flex flex-col h-screen bg-[#0a0a0f] overflow-hidden animate-fade-in">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 sm:px-6 h-14 border-b border-white/[0.06] bg-white/[0.02] shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.08] overflow-hidden">
            {profile?.logo ? (
              <img src={profile.logo} alt="" className="size-full object-contain p-1.5" onError={(e) => { e.currentTarget.style.display = "none"; }} />
            ) : (
              <Building2 className="size-4 text-muted-foreground" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground/90 truncate">
                {profile?.companyName ?? report?.company ?? selectedTicker ?? ""}
              </h2>
              <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono shrink-0">{selectedTicker ?? ""}</Badge>
            </div>
            <div className="flex items-center gap-2 mt-0.5 text-[10px] text-muted-foreground/50">
              {profile?.sector && profile.sector !== "Refer to latest 10-K filing" && <span className="truncate">{profile.sector}</span>}
              {profile?.industry && profile.industry !== "Refer to latest 10-K filing" && <><span className="text-muted-foreground/30">·</span><span className="truncate">{profile.industry}</span></>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {report?.filingDate && report.filingDate !== "Unknown" && (
            <span className="hidden sm:flex items-center gap-1.5 text-[10px] text-muted-foreground/40">
              <Calendar className="size-3" /> {report.filingDate}
            </span>
          )}
          <div className="hidden sm:block h-4 w-px bg-white/[0.06]" />
          {loading ? (
            <span className="flex items-center gap-1.5 text-[10px] text-blue-400/70"><Loader2 className="size-3 animate-spin" /> Processing</span>
          ) : error ? (
            <span className="text-[10px] text-red-400/60">Error</span>
          ) : report ? (
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-400/60"><Check className="size-3" /> Complete</span>
          ) : (
            <span className="text-[10px] text-muted-foreground/40">Ready</span>
          )}
          <button onClick={onClose} className="flex size-8 items-center justify-center rounded-lg hover:bg-white/[0.08] transition-colors text-muted-foreground/50 hover:text-foreground/70" aria-label="Close workspace">
            <X className="size-4" />
          </button>
        </div>
      </header>

      {/* ── Tab Navigation ──────────────────────────────────── */}
      <div className="border-b border-white/[0.06] bg-white/[0.01] shrink-0">
        <TabsList className="px-3 h-11">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="analysis">Analysis</TabsTrigger>
          <TabsTrigger value="evidence">Evidence{evidenceCount > 0 ? ` (${evidenceCount})` : ""}</TabsTrigger>
          <TabsTrigger value="metrics">Research Metrics</TabsTrigger>
          <TabsTrigger value="methodology">Methodology</TabsTrigger>
          <TabsTrigger value="provenance">Provenance</TabsTrigger>
        </TabsList>
      </div>

      {/* ── Scrollable Content ──────────────────────────────── */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden">
        {/* Overview */}
        <TabsContent value="overview">
          <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
            {profile && (
              <div>
                <h3 className={secLabel}>Company Profile</h3>
                <CompanyProfileCard profile={profile} className="w-full" />
              </div>
            )}
            <div>
              <h3 className={secLabel}>Mission Timeline</h3>
              <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
            </div>
            {report && (
              <div>
                <h3 className={secLabel}>Pipeline Metrics</h3>
                <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
              </div>
            )}
          </div>
        </TabsContent>

        {/* Analysis */}
        <TabsContent value="analysis">
          <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
            {report ? (
              <>
                <ExecutiveBrief report={report} loading={loading && !report.executiveSummary} />
                <div className="border-t border-white/[0.04] pt-6">
                  <h3 className={secLabel}>Detailed Analysis</h3>
                  <ProgressiveReport report={report} loading={loading} error={error} totalDurationMs={totalDurationMs} />
                </div>
              </>
            ) : loading ? (
              <ExecutiveBrief report={{
                company: "", ticker: "", filingDate: "", companySnapshot: "", executiveSummary: "",
                businessOverview: { conclusion: "", evidence: [] }, revenueAnalysis: { conclusion: "", evidence: [] },
                profitability: { conclusion: "", evidence: [] }, liquidity: { conclusion: "", evidence: [] },
                debtAnalysis: { conclusion: "", evidence: [] }, growth: { conclusion: "", evidence: [] },
                riskFactors: [], keyRatios: {}, strengths: [], weaknesses: [],
                recommendation: { verdict: "hold", rationale: "" }, confidenceScore: { score: 0, reasoning: "" },
              }} loading />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/40 text-sm">Waiting for analysis...</div>
            )}
          </div>
        </TabsContent>

        {/* Evidence */}
        <TabsContent value="evidence">
          <div className="p-4 sm:p-5 max-w-5xl mx-auto">
            {report ? (
              <EvidenceExplorer report={report} cik={profile?.cik} ticker={selectedTicker ?? undefined} />
            ) : (
              <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/40 text-sm">No evidence generated yet.</div>
            )}
          </div>
        </TabsContent>

        {/* Research Metrics */}
        <TabsContent value="metrics">
          <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
            <div>
              <h3 className={secLabel}>Confidence Assessment</h3>
              {report ? <ConfidenceAssessment report={report} /> : (
                <div className="flex flex-col items-center justify-center py-12 text-muted-foreground/40 text-sm">Confidence metrics computed after analysis.</div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Methodology */}
        <TabsContent value="methodology">
          <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
            <div>
              <h3 className={secLabel}>Methodology</h3>
              <MethodologyPanel />
            </div>
          </div>
        </TabsContent>

        {/* Provenance */}
        <TabsContent value="provenance">
          <div className="p-4 sm:p-5 max-w-5xl mx-auto">
            <AnalysisProvenance
              steps={steps}
              invocations={invocations}
              report={report}
              ticker={selectedTicker ?? ""}
              totalDurationMs={totalDurationMs}
              loading={loading}
            />
          </div>
        </TabsContent>
      </div>

      {/* ── Bottom Status Bar ──────────────────────────────── */}
      <footer className="h-8 shrink-0 border-t border-white/[0.06] bg-white/[0.01] flex items-center justify-between px-4 sm:px-6 text-[10px] text-muted-foreground/40">
        <div className="flex items-center gap-3">
          <span>FinTrace · Analysis Workspace</span>
          {selectedTicker && <span className="font-mono">{selectedTicker}</span>}
        </div>
        <div className="flex items-center gap-3">
          {evidenceCount > 0 && <span>{evidenceCount} citation{evidenceCount !== 1 ? "s" : ""}</span>}
          {totalDurationMs > 0 && <span className="font-mono">{formatDurationShort(totalDurationMs)}</span>}
          {report && <span className="text-emerald-400/40">Report Ready</span>}
        </div>
      </footer>
    </div>
  );
}
