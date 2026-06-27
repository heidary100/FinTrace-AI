"use client";

import { useState, useRef, useCallback } from "react";
import { toast } from "sonner";
import {
  Building2, FileText, BarChart3, Calendar, Gauge, Zap, Frown, AlertTriangle, Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent, ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { CompanyGrid } from "./company-grid";
import { ReportViewer } from "@/features/report-viewer";
import { Badge } from "@/components/ui/badge";
import { Dialog } from "@/components/ui/dialog";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { MethodologyPanel } from "@/components/ui/methodology-panel";

function makeEmptyReport(ticker: string): AgentReport {
  const empty = { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> };
  return {
    company: ticker.toUpperCase(),
    ticker: ticker.toUpperCase(),
    filingDate: "Unknown",
    companySnapshot: "",
    executiveSummary: "",
    businessOverview: empty,
    revenueAnalysis: empty,
    profitability: empty,
    liquidity: empty,
    debtAnalysis: empty,
    growth: empty,
    riskFactors: [],
    keyRatios: {},
    strengths: [],
    weaknesses: [],
    recommendation: { verdict: "hold", rationale: "" },
    confidenceScore: { score: 0, reasoning: "" },
  };
}

export function HeroSection() {
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<ActivityStep[]>([]);
  const [report, setReport] = useState<AgentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const [reportVisible, setReportVisible] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [invocations, setInvocations] = useState<ToolInvocationEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const resetAnalysis = useCallback(() => {
    // Abort any ongoing request
    abortRef.current?.abort();
    // Reset all analysis-related state
    setSelectedTicker(null);
    setReport(null);
    setError(null);
    setStreamingText("");
    setReportVisible(false);
    setSteps([]);
    setProfile(null);
    setInvocations([]);
    setLoading(false);
  }, []);

  const handleSelect = useCallback(async (ticker: string) => {
    // If there's an ongoing request, abort it first
    abortRef.current?.abort();

    console.log("[HeroSection] selected", ticker);

    setSelectedTicker(ticker);
    setReport(null);
    setError(null);
    setStreamingText("");
    setReportVisible(false);
    setSteps([]);
    setProfile(null);
    setInvocations([]);
    setLoading(true);

    // Fetch company profile (best-effort)
    try {
      const profileRes = await fetch(`/api/company?ticker=${encodeURIComponent(ticker)}`);
      if (profileRes.ok) {
        const p = await profileRes.json();
        if (!p.error) setProfile(p);
      }
    } catch {
      // best-effort, ignore profile errors
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Request failed" }));
        throw new Error(err.error ?? `HTTP ${res.status}`);
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error("No response body");

      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";

        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const data = JSON.parse(line);

            if (data.type === "step") {
              const ev = data as Extract<AgentEvent, { type: "step" }>;
              const now = Date.now();
              setSteps((prev) => {
                const existing = prev.find((s) => s.id === ev.id);
                if (existing) {
                  const startedAt = existing.startedAt ?? now;
                  const durationMs = ev.status === "completed" || ev.status === "error"
                    ? now - startedAt
                    : undefined;
                  return prev.map((s) =>
                    s.id === ev.id
                      ? { ...s, status: ev.status, details: ev.details, timestamp: now, durationMs }
                      : s,
                  );
                }
                return [...prev, {
                  id: ev.id,
                  label: ev.label,
                  status: ev.status,
                  details: ev.details,
                  timestamp: now,
                  startedAt: now,
                }];
              });
            } else if (data.type === "section") {
              const section = data.section as string;
              const payload = data.data as Record<string, unknown>;

              setReport((prev) => {
                const next = { ...(prev ?? makeEmptyReport(ticker)) };
                switch (section) {
                  case "companySnapshot":
                    next.companySnapshot = String(payload.content ?? "");
                    break;
                  case "executiveSummary":
                    next.executiveSummary = String(payload.content ?? "");
                    break;
                  case "businessOverview":
                  case "revenueAnalysis":
                  case "profitability":
                  case "liquidity":
                  case "debtAnalysis":
                  case "growth":
                    (next as Record<string, unknown>)[section] = {
                      conclusion: String(payload.conjection ?? ""),
                      evidence: Array.isArray(payload.evidence) ? payload.evidence : [],
                    };
                    break;
                  case "riskFactors":
                    next.riskFactors = Array.isArray(payload.items) ? payload.items as string[] : [];
                    break;
                  case "keyRatios":
                    next.keyRatios = (typeof payload.ratios === "object" && payload.ratios !== null ? payload.ratios : {}) as Record<string, { value: string; interpretation: string }>;
                    break;
                  case "strengths":
                    next.strengths = Array.isArray(payload.items) ? (payload.items as Record<string, unknown>[]).map(s => ({
                      conclusion: String(s.convention ?? ""),
                      evidence: Array.isArray(s.evidence) ? s.evidence as Array<{ source: string; data: string; calculation: string }> : [],
                    })) : [];
                    break;
                  case "weaknesses":
                    next.weaknesses = Array.isArray(payload.items) ? (payload.items as Record<string, unknown>[]).map(w => ({
                      conclusion: String(w.convention ?? ""),
                      evidence: Array.isArray(w.evidence) ? w.evidence as Array<{ source: string; data: string; calculation: string }> : [],
                    })) : [];
                    break;
                  case "recommendation":
                    next.recommendation = {
                      verdict: (["strong-buy", "buy", "hold", "sell", "strong-sell"].includes(payload.verdict as string) ? payload.verdict as AgentReport["recommendation"]["verdict"] : "hold"),
                      rationale: String(payload.rationale ?? ""),
                    };
                    break;
                  case "confidenceScore":
                    next.confidenceScore = {
                      score: typeof payload.score === "number" ? Math.max(0, Math.min(1, payload.score)) : 0,
                      reasoning: String(payload.reasoning ?? ""),
                    };
                    break;
                }
                return next;
              });
            } else if (data.type === "text-delta") {
              setStreamingText((prev) => prev + (data as { text: string }).text);
            } else if (data.type === "tool-invocation") {
              setInvocations((prev) => [...prev, data as ToolInvocationEvent]);
            } else if (data.type === "report") {
              console.log("[HeroSection] received final report event", data.report);
              const r = data.report as AgentReport;
              if (r && typeof r === "object") {
                setReport(r);
              }
            } else if (data.type === "error") {
              throw new Error(data.error);
            }
          } catch (e) {
            if (e instanceof Error && !(e instanceof SyntaxError)) {
              // If it's an abort error, ignore silently
              if (e.name === "AbortError") {
                console.log("[HeroSection] request aborted");
                return;
              }
              throw e;
            }
          }
        }
      }

      console.log("[HeroSection] stream complete");
      setLoading(false);
      setStreamingText("");
      setTimeout(() => setReportVisible(true), 100);
      toast.success(`Analysis for ${ticker.toUpperCase()} complete`);
    } catch (err) {
      // If abort, do nothing
      if (err instanceof Error && err.name === "AbortError") {
        console.log("[HeroSection] request aborted");
        resetAnalysis(); // clean up state
        return;
      }
      const message = err instanceof Error ? err.message : "Analysis failed";
      console.error("[HeroSection] error", message);
      setError(message);
      setLoading(false);
      setStreamingText("");
      toast.error(message);
      // Reset state on error as well
      resetAnalysis();
    }
  }, [resetAnalysis]);

  const totalDurationMs = invocations
    .filter((i) => i.durationMs > 0)
    .reduce((sum, i) => sum + i.durationMs, 0);

  return (
    <div className="flex flex-1">
      {/* Main content: Company Selection */}
      <section className="flex flex-col flex-1 px-6 py-24 border-t border-border/30 min-w-0 dark:border-border/50">
        <div className="max-w-6xl mx-auto w-full">
          <div className="text-center mb-14">
            <span className="text-label">
              Security Analysis
            </span>
            <h2 className="text-heading mt-3 text-foreground/90 dark:text-foreground/80">
              Select a Company
            </h2>
            <p className="text-body text-muted-foreground/80 dark:text-muted-foreground/60 mt-3 max-w-xl mx-auto leading-relaxed">
              Select a publicly traded company to initiate an autonomous analysis. FinTrace AI will retrieve the latest SEC 10-K filing, extract structured financial data, compute quantitative metrics, and produce a fully cited research report.
            </p>
          </div>

          <CompanyGrid
            onSelect={handleSelect}
            disabled={loading}
            selectedTicker={selectedTicker}
            groupByTier
            columns={4}
          />
        </div>
      </section>

      {/* Premium Financial Intelligence Workspace */}
      <Dialog open={!!selectedTicker} onClose={() => setSelectedTicker(null)} className="w-full max-w-[1440px] max-h-[90vh]">
        <div className="flex flex-col h-full bg-[#0a0a0f] border border-white/[0.06]">
          {/* ── Header ────────────────────────────────────────────── */}
          <div className="flex items-center justify-between px-5 py-3 border-b border-white/[0.06] bg-white/[0.02] shrink-0">
            <div className="flex items-center gap-4 min-w-0">
              {/* Logo */}
              <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.08] overflow-hidden">
                {profile?.logo ? (
                  <img
                    src={profile.logo}
                    alt=""
                    className="size-full object-contain p-1.5"
                    onError={(e) => { e.currentTarget.style.display = "none"; }}
                  />
                ) : (
                  <Building2 className="size-4 text-muted-foreground" />
                )}
              </div>
              {/* Name + Ticker */}
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-semibold text-foreground/90 truncate">
                    {profile?.companyName ?? report?.company ?? selectedTicker ?? ""}
                  </h2>
                  <Badge variant="outline" className="text-[10px] px-1.5 py-0 font-mono">
                    {selectedTicker ?? ""}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-0.5">
                  {profile?.sector && profile.sector !== "Refer to latest 10-K filing" && (
                    <span className="text-[11px] text-muted-foreground/60 truncate">{profile.sector}</span>
                  )}
                  {profile?.industry && profile.industry !== "Refer to latest 10-K filing" && (
                    <>
                      <span className="text-muted-foreground/30">·</span>
                      <span className="text-[11px] text-muted-foreground/60 truncate">{profile.industry}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 shrink-0">
              {/* Filing date */}
              {report?.filingDate && report.filingDate !== "Unknown" && (
                <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-muted-foreground/60">
                  <Calendar className="size-3" />
                  <span>{report.filingDate}</span>
                </div>
              )}
              {/* Agent status */}
              <div className="flex items-center gap-2">
                {loading ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-blue-400/80">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400/40" />
                      <span className="relative inline-flex size-2 rounded-full bg-blue-400" />
                    </span>
                    Analysing
                  </div>
                ) : error ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-red-400/80">
                    <span className="size-2 rounded-full bg-red-400" />
                    Error
                  </div>
                ) : report ? (
                  <div className="flex items-center gap-1.5 text-[11px] text-emerald-400/80">
                    <span className="size-2 rounded-full bg-emerald-400" />
                    Complete
                  </div>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground/60">
                    <span className="size-2 rounded-full bg-muted-foreground/30" />
                    Idle
                  </div>
                )}
              </div>
              {/* Close */}
              <button
                onClick={() => setSelectedTicker(null)}
                className="p-1.5 rounded-md hover:bg-white/[0.06] transition-colors text-muted-foreground/60 hover:text-foreground/80"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="size-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          {/* ── Body ──────────────────────────────────────────────── */}
          <div className="flex flex-1 min-h-0">
            {/* ─── Left Panel (30%) — Company Snapshot + Metadata ─── */}
            <div className="w-[30%] shrink-0 border-r border-white/[0.06] overflow-y-auto bg-white/[0.01]">
              <div className="p-4 space-y-5">
                {/* Company Snapshot */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <Building2 className="size-3.5 text-muted-foreground/50" />
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
                      Company Snapshot
                    </span>
                  </div>
                  {report?.companySnapshot ? (
                    <p className="text-xs leading-relaxed text-foreground/70">{report.companySnapshot}</p>
                  ) : loading ? (
                    <div className="space-y-2 animate-pulse">
                      <div className="h-2.5 rounded bg-white/[0.06]" style={{ width: "85%" }} />
                      <div className="h-2.5 rounded bg-white/[0.06]" style={{ width: "70%" }} />
                      <div className="h-2.5 rounded bg-white/[0.06]" style={{ width: "60%" }} />
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground/40 italic">Loading snapshot...</p>
                  )}
                </div>

                {/* Filing Metadata */}
                <div>
                  <div className="flex items-center gap-1.5 mb-2">
                    <FileText className="size-3.5 text-muted-foreground/50" />
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
                      Filing Metadata
                    </span>
                  </div>
                  <div className="space-y-1.5">
                    <MetaRow label="Filing Date" value={report?.filingDate && report.filingDate !== "Unknown" ? report.filingDate : loading ? "Loading..." : "—"} />
                    <MetaRow label="CIK" value={profile?.cik || "—"} />
                    <MetaRow label="Exchange" value={profile?.exchange || "—"} />
                    <MetaRow label="Ticker" value={selectedTicker ?? "—"} />
                    <MetaRow label="Company" value={profile?.companyName ?? report?.company ?? selectedTicker ?? "—"} />
                  </div>
                </div>

                {/* Market Information */}
                {profile && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <BarChart3 className="size-3.5 text-muted-foreground/50" />
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
                        Market Information
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      <MetaRow label="Sector" value={profile.sector} />
                      <MetaRow label="Industry" value={profile.industry} />
                      {profile.marketCap !== "Not available" && (
                        <MetaRow label="Market Cap" value={profile.marketCap} />
                      )}
                      <MetaRow label="Headquarters" value={profile.headquarters} />
                    </div>
                  </div>
                )}

                {/* Quick Metrics */}
                {report && Object.keys(report.keyRatios).length > 0 && (
                  <div>
                    <div className="flex items-center gap-1.5 mb-2">
                      <Gauge className="size-3.5 text-muted-foreground/50" />
                      <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
                        Key Metrics
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-1.5">
                      {Object.entries(report.keyRatios).slice(0, 6).map(([key, ratio]) => (
                        <div key={key} className="flex items-center justify-between rounded bg-white/[0.03] px-2.5 py-1.5">
                          <span className="text-[10px] text-muted-foreground/60 font-medium">{key}</span>
                          <span className="text-xs font-mono font-semibold text-foreground/80">{ratio.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Methodology */}
                {(loading || report) && (
                  <MethodologyPanel steps={steps} loading={loading} />
                )}
              </div>
            </div>

            {/* ─── Right Panel (70%) — Activity + Report ──────────── */}
            <div className="flex-1 flex flex-col min-w-0">
              {/* Live Agent Activity — Execution Timeline */}
              <div className="shrink-0 border-b border-white/[0.06]">
                <div className="px-3 py-2">
                  <div className="flex items-center gap-2 mb-1.5 px-1">
                    <Activity className="size-3 text-muted-foreground/40" />
                    <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                      Execution
                    </span>
                  </div>
                  <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
                </div>
              </div>

              {/* Financial Report (Accordion) */}
              <div className="flex-1 overflow-y-auto">
                {report && selectedTicker ? (
                  <>
                    {/* Strengths/Weaknesses strip */}
                    {(report.strengths.length > 0 || report.weaknesses.length > 0) && (
                      <div className="flex gap-3 px-4 py-2 border-b border-white/[0.06] bg-white/[0.01]">
                        {report.strengths.length > 0 && (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <Zap className="size-3 text-emerald-400/70" />
                            <span className="text-emerald-400/70 font-medium">{report.strengths.length}</span>
                            <span className="text-muted-foreground/50">strengths</span>
                          </div>
                        )}
                        {report.weaknesses.length > 0 && (
                          <div className="flex items-center gap-1.5 text-[11px]">
                            <Frown className="size-3 text-red-400/70" />
                            <span className="text-red-400/70 font-medium">{report.weaknesses.length}</span>
                            <span className="text-muted-foreground/50">weaknesses</span>
                          </div>
                        )}
                      </div>
                    )}
                    <ReportViewer ticker={selectedTicker} report={report} loading={loading} cik={profile?.cik} totalDurationMs={totalDurationMs} />
                  </>
                ) : error ? (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center p-6">
                      <AlertTriangle className="size-8 text-red-400/50 mx-auto mb-3" />
                      <p className="text-sm text-red-400/70">{error}</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-center h-full">
                    <div className="text-center p-6">
                      <div className="flex items-center justify-center mb-4">
                        <div className="size-6 animate-spin rounded-full border-2 border-primary/30 border-t-primary/80" />
                      </div>
                      <p className="text-xs text-muted-foreground/50">Initializing analysis...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

/* ─── Helpers ─────────────────────────────────────────────────── */
function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-muted-foreground/50">{label}</span>
      <span className="text-[11px] text-foreground/70 font-medium truncate text-right max-w-[60%]">{value}</span>
    </div>
  );
}

