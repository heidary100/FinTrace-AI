"use client";

import { useRef, useEffect, useCallback, useState } from "react";
import {
  Building2, X, Check, Loader2, Timer, FileText, AlertTriangle,
} from "lucide-react";
import { TabsRoot, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Badge } from "@/components/ui/badge";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import { EvidenceExplorer } from "@/components/ui/evidence-explorer";
import { ConfidenceAssessment } from "@/components/ui/confidence-assessment";
import { AnalysisProvenance } from "@/components/ui/analysis-provenance";
import { MethodologyPanel } from "@/components/ui/methodology-panel";
import { AnalysisWorkspace } from "@/components/ui/analysis-workspace";
import { DevDiagnostics } from "@/components/ui/dev-diagnostics";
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
    ...report.businessOverview.evidence, ...report.revenueAnalysis.evidence,
    ...report.profitability.evidence, ...report.liquidity.evidence,
    ...report.debtAnalysis.evidence, ...report.growth.evidence,
    ...(report.strengths ?? []).flatMap((s) => s.evidence),
    ...(report.weaknesses ?? []).flatMap((w) => w.evidence),
  ];
}

function formatDurationShort(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

const TAB_VALUES = ["overview", "analysis", "risk", "evidence", "methodology", "provenance"] as const;
type TabValue = (typeof TAB_VALUES)[number];

export function FinancialIntelligenceWorkspace({
  steps, invocations, loading, report, profile, selectedTicker, totalDurationMs, error, onClose,
}: FinancialIntelligenceWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<TabValue>("overview");
  const allEvidence = report ? getAllEvidence(report) : [];
  const evidenceCount = allEvidence.length;
  const [analysisId] = useState(() => `AN-${Date.now().toString(36).slice(-6).toUpperCase()}`);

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
    <div className="flex flex-col flex-1 min-h-0 bg-[#0a0a0f] overflow-hidden animate-fade-in">
      {/* ── Header ──────────────────────────────────────────── */}
      <header className="flex items-center justify-between px-4 sm:px-6 h-14 border-b border-white/[0.06] bg-[#0a0a0f]/95 backdrop-blur-md shrink-0">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button onClick={onClose} className="flex items-center gap-1 text-[11px] text-muted-foreground/50 hover:text-foreground/70 transition-colors shrink-0 mr-1" aria-label="Back to companies">
            <svg xmlns="http://www.w3.org/2000/svg" className="size-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            <span className="hidden sm:inline">Back</span>
          </button>
          <div className="hidden sm:block h-5 w-px bg-white/[0.06]" />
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

        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-mono text-muted-foreground/40">
            <span className="text-muted-foreground/20">ID</span> {analysisId}
          </span>
          {totalDurationMs > 0 && (
            <span className="hidden sm:flex items-center gap-1 text-[10px] text-muted-foreground/40 font-mono">
              <Timer className="size-3" /> {formatDurationShort(totalDurationMs)}
            </span>
          )}
          {evidenceCount > 0 && (
            <span className="hidden sm:flex items-center gap-1 text-[10px] text-muted-foreground/40">
              <FileText className="size-3" /> {evidenceCount}
            </span>
          )}
          <div className="hidden sm:block h-5 w-px bg-white/[0.06]" />
          {loading ? (
            <span className="flex items-center gap-1.5 text-[10px] text-blue-400/70"><Loader2 className="size-3 animate-spin" /> Processing</span>
          ) : error ? (
            <span className="flex items-center gap-1.5 text-[10px] text-red-400/60"><X className="size-3" /> Error</span>
          ) : report ? (
            <span className="flex items-center gap-1.5 text-[10px] text-emerald-400/60"><Check className="size-3" /> Complete</span>
          ) : (
            <span className="flex items-center gap-1.5 text-[10px] text-muted-foreground/40"><span className="size-1.5 rounded-full bg-muted-foreground/30" /> Ready</span>
          )}
          <button onClick={onClose} className="flex size-7 items-center justify-center rounded-md hover:bg-white/[0.08] transition-colors text-muted-foreground/40 hover:text-foreground/70" aria-label="Close workspace">
            <X className="size-3.5" />
          </button>
        </div>
      </header>

      {/* ── Tabs ────────────────────────────────────────────── */}
      <TabsRoot defaultValue="overview" onValueChange={handleTabChange} className="flex flex-col min-h-0 flex-1">
        <div className="border-b border-white/[0.06] bg-white/[0.01] shrink-0">
          <TabsList className="px-3 h-11">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="analysis">Analysis</TabsTrigger>
            <TabsTrigger value="risk">Risk</TabsTrigger>
            <TabsTrigger value="evidence">Evidence{evidenceCount > 0 ? ` (${evidenceCount})` : ""}</TabsTrigger>
            <TabsTrigger value="methodology">Methodology</TabsTrigger>
            <TabsTrigger value="provenance">Provenance</TabsTrigger>
          </TabsList>
        </div>

        {/* ── Single Scroll Container ──────────────────────────── */}
        <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
          {/* Overview — Executive Brief + Health + Confidence + Timeline + Metrics */}
          <TabsContent value="overview">
            <ErrorBoundary>
              <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
                {report && (
                  <div>
                    <h3 className={secLabel}>Executive Brief</h3>
                    <ExecutiveBrief report={report} loading={loading && !report.executiveSummary} />
                  </div>
                )}
                <div>
                  <h3 className={secLabel}>Mission Timeline</h3>
                  <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
                </div>
                {report && (
                  <div>
                    <h3 className={secLabel}>Confidence Assessment</h3>
                    <ConfidenceAssessment report={report} />
                  </div>
                )}
                {report && (
                  <div>
                    <h3 className={secLabel}>Pipeline Metrics</h3>
                    <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
                  </div>
                )}
              </div>
            </ErrorBoundary>
          </TabsContent>

          {/* Analysis — Revenue, Profitability, Liquidity, Debt, Growth, Recommendation */}
          <TabsContent value="analysis">
            <ErrorBoundary>
              <AnalysisWorkspace
                report={report} loading={loading} error={error}
                steps={steps} invocations={invocations} profile={profile}
                selectedTicker={selectedTicker} totalDurationMs={totalDurationMs}
                onRetry={onClose}
              />
            </ErrorBoundary>
          </TabsContent>

          {/* Risk — Risk factors and anomaly signals */}
          <TabsContent value="risk">
            <ErrorBoundary>
              <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
                {report?.riskFactors && report.riskFactors.length > 0 ? (
                  <div className="space-y-4">
                    <h3 className={secLabel}>Risk Factors</h3>
                    <div className="space-y-2">
                      {report.riskFactors.map((factor, i) => (
                        <div key={i} className="rounded-xl border border-amber-500/10 bg-amber-500/[0.03] p-4 flex items-start gap-3">
                          <AlertTriangle className="size-4 text-amber-400/60 mt-0.5 shrink-0" />
                          <p className="text-sm text-amber-200/80 leading-relaxed">{factor}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : report ? (
                  <div className="rounded-xl border border-emerald-500/10 bg-emerald-500/[0.02] p-4 flex items-center gap-3">
                    <Check className="size-4 text-emerald-400/60 shrink-0" />
                    <p className="text-sm text-emerald-400/70">No significant risk factors identified in the SEC filing data.</p>
                  </div>
                ) : loading ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-2">
                        <div className="flex items-center gap-2">
                          <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
                          <div className="h-3 w-32 rounded animate-skeleton bg-white/[0.06]" />
                        </div>
                        <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "80%" }} />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </ErrorBoundary>
          </TabsContent>

          {/* Evidence */}
          <TabsContent value="evidence">
            <ErrorBoundary>
              <div className="p-4 sm:p-5 max-w-5xl mx-auto">
                {report ? (
                  <EvidenceExplorer report={report} cik={profile?.cik} ticker={selectedTicker ?? undefined} />
                ) : (
                  <div className="flex flex-col items-center justify-center py-20 text-muted-foreground/40 text-sm">No evidence generated yet.</div>
                )}
              </div>
            </ErrorBoundary>
          </TabsContent>

          {/* Methodology */}
          <TabsContent value="methodology">
            <ErrorBoundary>
              <div className="p-4 sm:p-5 space-y-6 max-w-5xl mx-auto">
                <MethodologyPanel />
              </div>
            </ErrorBoundary>
          </TabsContent>

          {/* Provenance */}
          <TabsContent value="provenance">
            <ErrorBoundary>
              <div className="p-4 sm:p-5 max-w-5xl mx-auto">
                <AnalysisProvenance
                  steps={steps} invocations={invocations} report={report}
                  ticker={selectedTicker ?? ""} totalDurationMs={totalDurationMs} loading={loading}
                />
              </div>
            </ErrorBoundary>
          </TabsContent>
        </div>
      </TabsRoot>

      {/* ── Bottom Status Bar ──────────────────────────────── */}
      <footer className="h-8 shrink-0 border-t border-white/[0.06] bg-white/[0.01] flex items-center justify-between px-3 sm:px-6 text-[10px] text-muted-foreground/40">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden sm:inline">FinTrace</span>
          {selectedTicker && <span className="font-mono">{selectedTicker}</span>}
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          {evidenceCount > 0 && <span>{evidenceCount} citation{evidenceCount !== 1 ? "s" : ""}</span>}
          {totalDurationMs > 0 && <span className="font-mono">{formatDurationShort(totalDurationMs)}</span>}
          {report && <span className="text-emerald-400/40 hidden sm:inline">Ready</span>}
        </div>
      </footer>

      <DevDiagnostics selectedTicker={selectedTicker} loading={loading} error={error} report={report} profile={profile} steps={steps} invocations={invocations} totalDurationMs={totalDurationMs} />
    </div>
  );
}
