"use client";

import { useRef, useEffect, useCallback } from "react";
import { useState } from "react";
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { AlertTriangle, Gauge, BookOpen, Lightbulb } from "lucide-react";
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

const TAB_VALUES = ["overview", "analysis", "evidence", "metrics", "methodology"] as const;
type TabValue = (typeof TAB_VALUES)[number];

export function FinancialIntelligenceWorkspace({
  steps,
  invocations,
  loading,
  report,
  profile,
  selectedTicker,
  totalDurationMs,
  error,
  onClose,
}: FinancialIntelligenceWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabValue>("overview");
  const allEvidence = report ? getAllEvidence(report) : [];

  // ─── Per-tab scroll position preservation ────────────────────
  const scrollPositions = useRef<Record<string, number>>({});
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Save scroll position on scroll
  useEffect(() => {
    const container = scrollContainerRef.current;
    if (!container) return;
    const handleScroll = () => {
      scrollPositions.current[activeTab] = container.scrollTop;
    };
    container.addEventListener("scroll", handleScroll, { passive: true });
    return () => container.removeEventListener("scroll", handleScroll);
  }, [activeTab]);

  // Restore scroll position on tab change
  const handleTabChange = useCallback((value: string) => {
    // Save current scroll position before switching
    if (scrollContainerRef.current) {
      scrollPositions.current[activeTab] = scrollContainerRef.current.scrollTop;
    }
    const newTab = value as TabValue;
    setActiveTab(newTab);
    // Restore scroll position after the new tab content renders
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (scrollContainerRef.current) {
          scrollContainerRef.current.scrollTop = scrollPositions.current[newTab] ?? 0;
        }
      });
    });
  }, [activeTab]);

  const sectionLabel = "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

  return (
    <div className="flex flex-col h-full bg-[#0a0a0f] overflow-hidden">
      <TabsRoot defaultValue="overview" onValueChange={handleTabChange}>
        {/* ─── Tab Navigation (top) ─────────────────────────────── */}
        <div className="border-b border-white/[0.06] bg-white/[0.01] shrink-0">
          <TabsList className="px-3 h-11">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="evidence">
              Evidence{allEvidence.length > 0 ? ` (${allEvidence.length})` : ""}
            </TabsTrigger>
            <TabsTrigger value="metrics">Research Metrics</TabsTrigger>
            <TabsTrigger value="methodology">Methodology</TabsTrigger>
          </TabsList>
        </div>

        {/* ─── Scrollable Tab Content ───────────────────────────── */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overflow-x-hidden">
          {/* ─── Overview ─────────────────────────────────────────── */}
          <TabsContent value="overview">
            <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
              {profile && (
                <div>
                  <h3 className={sectionLabel}>Company Profile</h3>
                  <CompanyProfileCard profile={profile} className="w-full" />
                </div>
              )}
              <div>
                <h3 className={sectionLabel}>Mission Timeline</h3>
                <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
              </div>
              {report && (
                <div>
                  <h3 className={sectionLabel}>Pipeline Metrics</h3>
                  <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Analysis ─────────────────────────────────────────── */}
          <TabsContent value="analysis">
            <div className="p-4 sm:p-6 space-y-8 max-w-5xl mx-auto">
              {report && (
                <div>
                  <ExecutiveBrief report={report} loading={loading && !report.executiveSummary} />
                  <div className="mt-6 border-t border-white/[0.04] pt-6">
                    <h3 className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-4">
                      Detailed Analysis
                    </h3>
                    <ProgressiveReport
                      report={report}
                      loading={loading}
                      error={error}
                      totalDurationMs={totalDurationMs}
                    />
                  </div>
                </div>
              )}
              {!report && loading && (
                <ExecutiveBrief
                  report={{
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
                  loading
                />
              )}
              {!report && !loading && error && (
                <ProgressiveReport
                  report={null}
                  loading={false}
                  error={error}
                  totalDurationMs={totalDurationMs}
                />
              )}
              {!report && !loading && !error && (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="size-12 rounded-full border border-dashed border-white/[0.04] flex items-center justify-center mb-4">
                    <Lightbulb className="size-5 text-muted-foreground/20" />
                  </div>
                  <p className="text-sm text-muted-foreground/40">No analysis data available</p>
                  <p className="text-xs text-muted-foreground/25 mt-1">Run an analysis to see the executive summary here.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Evidence ─────────────────────────────────────────── */}
          <TabsContent value="evidence">
            <div className="p-4 sm:p-6 max-w-5xl mx-auto">
              {report ? (
                <EvidenceExplorer
                  report={report}
                  cik={profile?.cik}
                  ticker={selectedTicker ?? undefined}
                />
              ) : loading ? (
                <EvidenceExplorer
                  report={{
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
                  loading
                />
              ) : (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="size-12 rounded-full border-2 border-dashed border-white/[0.04] flex items-center justify-center mb-4">
                    <BookOpen className="size-5 text-muted-foreground/20" />
                  </div>
                  <p className="text-sm text-muted-foreground/40">No evidence collected</p>
                  <p className="text-xs text-muted-foreground/25 mt-1">Select a company and run an analysis to populate citations.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Research Metrics ─────────────────────────────────── */}
          <TabsContent value="metrics">
            <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
              <div>
                <h3 className={sectionLabel}>Confidence Assessment</h3>
                {report ? (
                  <ConfidenceAssessment report={report} />
                ) : (
                  <div className="flex flex-col items-center justify-center py-16">
                    <div className="size-12 rounded-full border border-dashed border-white/[0.04] flex items-center justify-center mb-4">
                      <Gauge className="size-5 text-muted-foreground/20" />
                    </div>
                    <p className="text-sm text-muted-foreground/40">No confidence data available</p>
                    <p className="text-xs text-muted-foreground/25 mt-1">Confidence metrics are computed after analysis completes.</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className={sectionLabel}>Research Notes</h3>
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 space-y-2">
                  <p className="text-xs text-muted-foreground/50 leading-relaxed">
                    Analysis conducted via the FinTrace autonomous financial analysis pipeline.
                    All financial data sourced from SEC EDGAR via the Company Facts XBRL API.
                  </p>
                  {report && (
                    <p className="text-xs text-muted-foreground/40 leading-relaxed">
                      Filing date: {report.filingDate}. Report generated on {new Date().toLocaleDateString()} at {new Date().toLocaleTimeString()}.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ─── Methodology ──────────────────────────────────────── */}
          <TabsContent value="methodology">
            <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
              <div>
                <h3 className={sectionLabel}>Methodology</h3>
                <MethodologyPanel />
              </div>
              <div>
                <h3 className={sectionLabel}>Analysis Provenance</h3>
                <AnalysisProvenance
                  steps={steps}
                  invocations={invocations}
                  report={report}
                  ticker={selectedTicker ?? ""}
                  totalDurationMs={totalDurationMs}
                  loading={loading}
                />
              </div>
            </div>
          </TabsContent>
        </div>
      </TabsRoot>
    </div>
  );
}
