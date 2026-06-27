"use client";

import { TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CompanyProfileCard } from "@/features/company-profile/components/company-profile-card";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { FinancialHealthSummary } from "@/components/ui/financial-health-summary";
import { EvidenceExplorer } from "@/components/ui/evidence-explorer";
import { MethodologyPanel } from "@/components/ui/methodology-panel";
import { cn } from "@/lib/utils";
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
                <h3 className={sectionLabel("Mission Progress")}>Mission Progress</h3>
                <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
              </div>
              {report && (
                <div>
                  <h3 className={sectionLabel("Research Metrics")}>Research Metrics</h3>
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
                <div className="flex items-center justify-center py-12">
                  <div className="text-center">
                    <div className="size-6 animate-spin rounded-full border-2 border-primary/30 border-t-primary/80 mx-auto mb-3" />
                    <p className="text-xs text-muted-foreground/50">Generating analysis...</p>
                  </div>
                </div>
              ) : error ? (
                <div className="flex items-center justify-center py-12">
                  <p className="text-sm text-red-400/70">{error}</p>
                </div>
              ) : (
                <div className="flex items-center justify-center py-12">
                  <p className="text-xs text-muted-foreground/40 italic">No analysis data available.</p>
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
                  loading
                />
              ) : (
                <div className="flex items-center justify-center py-12">
                  <p className="text-xs text-muted-foreground/40 italic">No evidence collected for this analysis.</p>
                </div>
              )}
            </div>
          </TabsContent>

          {/* ─── Methodology ──────────────────────────────────────── */}
          <TabsContent value="methodology">
            <div className="p-4 space-y-6">
              <div>
                <h3 className={sectionLabel("Methodology")}>Methodology</h3>
                <MethodologyPanel steps={steps} loading={loading} />
              </div>
              <div>
                <h3 className={sectionLabel("Analysis Provenance")}>Analysis Provenance</h3>
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 space-y-2">
                  {invocations.length > 0 && (
                    <Row label="Tool Invocations" value={String(invocations.length)} />
                  )}
                  {steps.length > 0 && (
                    <Row label="Pipeline Stages" value={String(steps.length)} />
                  )}
                  <Row
                    label="Execution Time"
                    value={totalDurationMs < 1000 ? `${totalDurationMs}ms` : `${(totalDurationMs / 1000).toFixed(1)}s`}
                  />
                  <Row label="Data Source" value="SEC EDGAR XBRL API" />
                </div>
              </div>
            </div>
          </TabsContent>

          {/* ─── Metrics ──────────────────────────────────────────── */}
          <TabsContent value="metrics">
            <div className="p-4 space-y-6">
              <div>
                <h3 className={sectionLabel("Confidence Assessment")}>Confidence Assessment</h3>
                {report ? (
                  <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-foreground/70">Overall Confidence</span>
                      <span className={cn(
                        "text-sm font-mono font-semibold",
                        report.confidenceScore.score >= 0.7 ? "text-emerald-400" :
                        report.confidenceScore.score >= 0.4 ? "text-amber-400" : "text-red-400",
                      )}>
                        {Math.round(report.confidenceScore.score * 100)}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/[0.03] overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all",
                          report.confidenceScore.score >= 0.7 ? "bg-emerald-500" :
                          report.confidenceScore.score >= 0.4 ? "bg-amber-500" : "bg-red-500",
                        )}
                        style={{ width: `${report.confidenceScore.score * 100}%` }}
                      />
                    </div>
                    {report.confidenceScore.reasoning && (
                      <p className="text-xs text-muted-foreground/50 leading-relaxed">
                        {report.confidenceScore.reasoning}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-8">
                    <p className="text-xs text-muted-foreground/40 italic">No confidence data available.</p>
                  </div>
                )}
              </div>
              <div>
                <h3 className={sectionLabel("Research Notes")}>Research Notes</h3>
                <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 space-y-2">
                  <p className="text-xs text-muted-foreground/50 leading-relaxed">
                    Analysis conducted using the FinTrace AI autonomous financial intelligence system.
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between text-xs text-muted-foreground/50">
      <span>{label}</span>
      <span className="font-mono">{value}</span>
    </div>
  );
}
