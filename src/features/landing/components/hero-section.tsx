"use client";

import { useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent, ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { CompanyGrid } from "./company-grid";
import { ReportViewer } from "@/features/report-viewer";
import { CompanyProfileCard } from "@/features/company-profile/components/company-profile-card";
import { AgentAvatar } from "@/features/layout";
import { Dialog } from "@/components/ui/dialog";

// We'll create a simple agent activity component inline for now
function AgentActivity({ steps, invocations }: { steps: ActivityStep[]; invocations: ToolInvocationEvent[] }) {
  return (
    <div className="space-y-4">
      {/* Steps */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2">
          <span>Execution Steps</span>
          <span className="text-xs">{steps.length} steps</span>
        </div>
        <div className="space-y-1">
          {steps.map((step, index) => (
            <div key={index} className={`
              flex items-center gap-2 px-3 py-2 rounded-lg
              ${step.status === "completed" ? "bg-emerald-50/50 border border-emerald-500/20" : 
                step.status === "error" ? "bg-red-50/50 border border-red-500/20" :
                "bg-blue-50/50 border border-blue-500/20"
            }`}>
              <div className="flex-1 text-xs font-mono">{step.label}</div>
              <div className="text-xs">{step.status}</div>
              {step.details && (
                <div className="text-xs text-muted-italic ml-4">{step.details}</div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Tool Invocations */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground mb-2">
          <span>Tool Invocations</span>
          <span className="text-xs">{invocations.length} invocations</span>
        </div>
        <div className="space-y-1">
          {invocations.map((inv, index) => (
            <div key={index} className={`
              flex items-center gap-2 px-3 py-2 rounded-lg
              ${inv.status === "completed" ? "bg-emerald-50/50 border border-emerald-500/20" : 
                inv.status === "error" ? "bg-red-50/50 border border-red-500/20" :
                "bg-blue-50/50 border border-blue-500/20"
            }`}>
              <div className="flex-1 text-xs">{inv.label}</div>
              <div className="text-xs">{inv.status}</div>
              {inv.durationMs > 0 && (
                <div className="text-xs text-muted-foreground ml-4">
                  {inv.durationMs < 1000 ? `${inv.durationMs}ms` : `${(inv.durationMs / 1000).toFixed(1)}s`}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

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
                  return prev.map((s) =>
                    s.id === ev.id
                      ? { ...s, status: ev.status, details: ev.details, timestamp: now }
                      : s,
                  );
                }
                return [...prev, { id: ev.id, label: ev.label, status: ev.status, details: ev.details, timestamp: now }];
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

  return (
    <div className="flex flex-1">
      {/* Main content: Company Selection */}
      <section className="flex flex-col flex-1 px-6 py-24 border-t border-border/30 min-w-0 dark:border-border/50">
        <div className="max-w-6xl mx-auto w-full">
          <div className="text-center mb-14">
            <span className="text-label">
              Company Selection
            </span>
            <h2 className="text-heading mt-3 text-foreground/90 dark:text-foreground/80">
              Select a Company to Analyze
            </h2>
            <p className="text-body text-muted-foreground/80 dark:text-muted-foreground/60 mt-3 max-w-xl mx-auto leading-relaxed">
              Each analysis retrieves the latest SEC 10-K filing and produces a structured
              evidence-backed report with financial ratios, risk evaluation, and investment recommendation.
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

      {/* Analysis Modal */}
      <Dialog open={!!selectedTicker} onClose={() => setSelectedTicker(null)} className="w-full max-w-[1400px]">
        <div className="flex flex-col h-full bg-black/5 backdrop-blur-md border border-border/20 dark:bg-white/5 dark:border-border/30">
          {/* Header with title and close button */}
          <div className="flex items-center justify-between px-4 py-3 bg-black/10 dark:bg-white/10 border-b border-border/20">
            <h2 className="text-lg font-semibold text-foreground/90 dark:text-foreground/80">
              Analysis: {selectedTicker ?? ""}
            </h2>
            <button
              onClick={() => setSelectedTicker(null)}
              className="p-2 rounded hover:bg-black/20 dark:hover:bg-white/20 transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Main content: Split layout */}
          <div className="flex-1 overflow-hidden">
            <div className="flex h-full">
              {/* Left Panel: Company Profile */}
              <div className="w-6w-72 border-r border-border/30 dark:border-border/40 flex-shrink-0 overflow-y-auto p-4">
                {/* Company profile (shown while loading and no report yet) */}
                {loading && profile && !report && (
                  <CompanyProfileCard profile={profile} className="mb-4" />
                )}
                {/* Placeholder when no profile or report */}
                {!loading && !profile && !report && (
                  <div className="text-center py-8">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-muted-foreground/50 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3" />
                    </svg>
                    <p className="text-sm text-muted-foreground/60 dark:text-muted-foreground/40">
                      Select a company to begin analysis
                    </p>
                  </div>
                )}
                {/* Show profile when available and no report yet */}
                {!loading && profile && !report && (
                  <CompanyProfileCard profile={profile} className="mb-4" />
                )}
              </div>

              {/* Right Panel: Agent Activity */}
              <div className="flex-1 overflow-hidden">
                {/* Agent Activity Tabs */}
                <div className="flex border-b border-border/30 dark:border-border/40">
                  <button
                    onClick={() => { /* TODO: Implement tab switching */ }}
                    className="flex-1 px-4 py-2 text-sm font-medium text-muted-foreground/60 hover:text-foreground/80 dark:hover:text-foreground/70 border-b-2 border-transparent hover:border-primary"
                  >
                    Steps
                  </button>
                  <button
                    onClick={() => { /* TODO: Implement tab switching */ }}
                    className="flex-1 px-4 py-2 text-sm font-medium text-muted-foreground/60 hover:text-foreground/80 dark:hover:text-foreground/70 border-b-2 border-transparent hover:border-primary"
                  >
                    Invocations
                  </button>
                </div>
                {/* Agent Activity Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  {steps.length > 0 || invocations.length > 0 ? (
                    <>
                      {/* Steps */}
                      <div className="space-y-2">
                        <h3 className="text-xs font-semibold text-muted-foreground/60 dark:text-muted-foreground/40 mb-2">
                          Execution Steps
                        </h3>
                        <div className="space-y-1">
                          {steps.length > 0 ? (
                            steps.map((step, index) => (
                              <div key={index} className={`
                                flex items-center gap-2 px-3 py-2 rounded-lg
                                ${step.status === "completed" ? "bg-emerald-50/50 border border-emerald-500/20" : 
                                  step.status === "error" ? "bg-red-50/50 border border-red-500/20" :
                                  "bg-blue-50/50 border border-blue-500/20"
                              }`}>
                                <div className="flex-1 text-xs font-mono">{step.label}</div>
                                <div className="text-xs">{step.status}</div>
                                {step.details && (
                                  <div className="text-xs text-muted-italic ml-4">{step.details}</div>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-4 text-xs text-muted-foreground/50 dark:text-muted-foreground/30 italic">
                              No steps yet
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Tool Invocations */}
                      <div className="space-y-4">
                        <h3 className="text-xs font-semibold text-muted-foreground/60 dark:text-muted-foreground/40 mb-2">
                          Tool Invocations
                        </h3>
                        <div className="space-y-1">
                          {invocations.length > 0 ? (
                            invocations.map((inv, index) => (
                              <div key={index} className={`
                                flex items-center gap-2 px-3 py-2 rounded-lg
                                ${inv.status === "completed" ? "bg-emerald-50/50 border border-emerald-500/20" : 
                                  inv.status === "error" ? "bg-red-50/50 border border-red-500/20" :
                                  "bg-blue-50/50 border border-blue-500/20"
                              }`}>
                                <div className="flex-1 text-xs">{inv.label}</div>
                                <div className="text-xs">{inv.status}</div>
                                {inv.durationMs > 0 && (
                                  <div className="text-xs text-muted-foreground ml-4">
                                    {inv.durationMs < 1000 ? `${inv.durationMs}ms` : `${(inv.durationMs / 1000).toFixed(1)}s`}
                                  </div>
                                )}
                              </div>
                            ))
                          ) : (
                            <div className="text-center py-4 text-xs text-muted-foreground/50 dark:text-muted-foreground/30 italic">
                              No invocations yet
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8">
                      <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-muted-foreground/50 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m2 0a2 2 0 100-4 2 2 0 000 4z" />
                      </svg>
                      <p className="text-sm text-muted-foreground/60 dark:text-muted-foreground/40">
                        Waiting for agent execution...
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Panel: Report Output */}
          <div className="border-t border-border/30 dark:border-border/40">
            {/* Loading state for report */}  
            {loading && !report && (
              <div className="p-6 text-center">
                <div className="flex items-center justify-center mb-4">
                  <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary/50 border-t-2" />
                </div>
                <p className="text-sm text-muted-foreground/60 dark:text-muted-foreground/40">
                  Generating report...
                </p>
              </div>
            )}
            {/* Error state */}
            {error && (
              <div className="p-6 text-center text-red-500">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                <span>{error}</span>
              </div>
            )}
            {/* Report */}
            {report && selectedTicker && (
              <ReportViewer ticker={selectedTicker} report={report} />
            )}
            {/* Placeholder when no report yet and not loading */}
            {!loading && !report && !error && (
              <div className="p-6 text-center text-muted-foreground/60 dark:text-muted-foreground/40">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-10 w-10 mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m2 0a2 2 0 100-4 2 2 0 000 4z" />
                </svg>
                <p className="text-sm">Analysis results will appear here</p>
              </div>
            )}
          </div>
        </div>
      </Dialog>
    </div>
  );
}