"use client";

import { TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { BookOpen, AlertTriangle, Gauge } from "lucide-react";
import { CompanyProfileCard } from "@/features/company-profile/components/company-profile-card";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { FinancialHealthSummary } from "@/components/ui/financial-health-summary";
import { EvidenceExplorer } from "@/components/ui/evidence-explorer";
import { ConfidenceAssessment } from "@/components/ui/confidence-assessment";
import { AnalysisProvenance } from "@/components/ui/analysis-provenance";
import { MethodologyPanel } from "@/components/ui/methodology-panel";
import { useState } from "react";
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
  const [activeTab, setActiveTab] = useState("overview");
  const allEvidence = report ? getAllEvidence(report) : [];

  const sectionLabel = (label: string) =>
    "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

  return (
    <div className="flex flex-col h-full bg-[#0a0a0f] overflow-hidden">
      {/* Tab Bar */}
      <TabsRoot defaultValue="overview" onValueChange={setActiveTab}>
        <div className="border-b border-white/[0.06] bg-white/[0.01] shrink-0 px-2 flex items-center">
          <TabsList>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="evidence">
              Evidence{allEvidence.length > 0 ? ` (${allEvidence.length})` : ""}
            </TabsTrigger>
            <TabsTrigger value="methodology">Methodology</TabsTrigger>
            <TabsTrigger value="metrics">Metrics</TabsTrigger>
          </TabsList>
        </div>

        {/* Tab Content Area */}
        <div className="flex-1 overflow-y-auto">
          {/* ─── Overview ─────────────────────────────────────────── */}
          <TabsContent value="overview">
            <div className="p-4 space-y-5">
              {profile && (
                <div>
                  <h3 className={sectionLabel("Company Profile")}>Company Profile</h3>
                  <CompanyProfileCard profile={profile} className="w-full" />
                </div>
              )}
              <div>
                <h3 className={sectionLabel("Mission Timeline")}>Mission Timeline</h3>
                <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
              </div>
              {report && (
                <div>
                  <h3 className={sectionLabel("Pipeline Metrics")}>Pipeline Metrics</h3>
                  <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Analysis ─────────────────────────────────────────── */}
          <TabsContent value="analysis">
            <div className="p-4 space-y-5">
              {report ? (
                <>
                  <div>
                    <h3 className={sectionLabel("Executive Brief")}>Executive Brief</h3>
                    <ExecutiveBrief report={report} totalDurationMs={totalDurationMs} />
                  </div>
                  <div>
                    <h3 className={sectionLabel("Financial Analysis")}>Financial Analysis</h3>
                    <FinancialHealthSummary report={report} />
                  </div>
                </>
              ) : loading ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary/60 mx-auto mb-4" />
                  <p className="text-sm text-muted-foreground/50">Processing analysis...</p>
                  <p className="text-xs text-muted-foreground/30 mt-1">Computing ratios and generating report sections.</p>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="size-12 rounded-full border border-red-500/10 bg-red-500/5 flex items-center justify-center mb-4">
                    <AlertTriangle className="size-5 text-red-400/60" />
                  </div>
                  <p className="text-sm text-red-400/70">{error}</p>
                  <p className="text-xs text-muted-foreground/30 mt-1">The analysis pipeline encountered an error. Try selecting another company.</p>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16">
                  <div className="size-12 rounded-full border border-dashed border-white/[0.04] flex items-center justify-center mb-4">
                    <BookOpen className="size-5 text-muted-foreground/20" />
                  </div>
                  <p className="text-sm text-muted-foreground/40">No analysis data available</p>
                  <p className="text-xs text-muted-foreground/25 mt-1">Run an analysis on a selected company to populate this view.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Evidence ─────────────────────────────────────────── */}
          <TabsContent value="evidence">
            <div className="p-4">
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

          {/* ─── Methodology ──────────────────────────────────────── */}
          <TabsContent value="methodology">
            <div className="p-4 space-y-6">
              <div>
                <h3 className={sectionLabel("Methodology")}>Methodology</h3>
                <MethodologyPanel />
              </div>
              <div>
                <h3 className={sectionLabel("Analysis Provenance")}>Analysis Provenance</h3>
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

          {/* ─── Metrics ──────────────────────────────────────────── */}
          <TabsContent value="metrics">
            <div className="p-4 space-y-6">
              <div>
                <h3 className={sectionLabel("Confidence Assessment")}>Confidence Assessment</h3>
                {report ? (
                  <ConfidenceAssessment report={report} />
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <div className="size-12 rounded-full border border-dashed border-white/[0.04] flex items-center justify-center mb-4">
                      <Gauge className="size-5 text-muted-foreground/20" />
                    </div>
                    <p className="text-sm text-muted-foreground/40">No confidence data available</p>
                    <p className="text-xs text-muted-foreground/25 mt-1">Confidence metrics are computed after analysis completes.</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className={sectionLabel("Research Notes")}>Research Notes</h3>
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
        </div>
      </TabsRoot>
    </div>
  );
}
