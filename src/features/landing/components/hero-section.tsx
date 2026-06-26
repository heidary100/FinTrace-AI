"use client";

import { useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent, ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { CompanyGrid } from "./company-grid";
import { AgentActivitySidebar } from "@/features/agent-activity";
import { ReportViewer } from "@/features/report-viewer";
import { CompanyProfileCard } from "@/features/company-profile";
import { DemoPanel } from "@/features/demo-panel";
import { AgentAvatar } from "@/features/layout";
import { Dialog } from "@/components/ui/dialog";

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
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [steps, setSteps] = useState<ActivityStep[]>([]);
  const [report, setReport] = useState<AgentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [streamingText, setStreamingText] = useState("");
  const [reportVisible, setReportVisible] = useState(false);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [invocations, setInvocations] = useState<ToolInvocationEvent[]>([]);
  const [demoVisible, setDemoVisible] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const handleSelect = useCallback(async (ticker: string) => {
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
    setSidebarVisible(true);
    setDialogOpen(true);
    setLoading(true);

    // Fetch company profile (best-effort)
    try {
      const profileRes = await fetch(`/api/company?ticker=${encodeURIComponent(ticker)}`);
      if (profileRes.ok) {
        const p = await profileRes.json();
        if (!p.error) setProfile(p);
      }
    } catch {
      // best-effort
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
                    s.id === ev.id ? { ...s, status: ev.status, details: ev.details, timestamp: now } : s,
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
                      conclusion: String(payload.conclusion ?? ""),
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
                      conclusion: String(s.conclusion ?? ""),
                      evidence: Array.isArray(s.evidence) ? s.evidence as Array<{ source: string; data: string; calculation: string }> : [],
                    })) : [];
                    break;
                  case "weaknesses":
                    next.weaknesses = Array.isArray(payload.items) ? (payload.items as Record<string, unknown>[]).map(w => ({
                      conclusion: String(w.conclusion ?? ""),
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
            if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
          }
        }
      }

      console.log("[HeroSection] stream complete");
      setLoading(false);
      setStreamingText("");
      setTimeout(() => setReportVisible(true), 100);
      toast.success(`Analysis for ${ticker.toUpperCase()} complete`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Analysis failed";
      console.error("[HeroSection] error", message);
      setError(message);
      setLoading(false);
      setStreamingText("");
      toast.error(message);
    }
  }, []);

  const closeDialog = useCallback(() => {
    console.log("[HeroSection] closing dialog");
    setDialogOpen(false);
    abortRef.current?.abort();
  }, []);

  return (
    <div className="flex flex-1">
      {/* Main content */}
      <section className="flex flex-col flex-1 px-6 py-24 border-t border-border/30 min-w-0">
        {/* Company Selection */}
        <div className="max-w-6xl mx-auto w-full">
          <div className="text-center mb-14">
            <span className="text-label">
              Company Selection
            </span>
            <h2 className="text-heading mt-3">
              Select a Company to Analyze
            </h2>
            <p className="text-body text-muted-foreground mt-3 max-w-xl mx-auto leading-relaxed">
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

      {/* Analysis Dialog */}
      <Dialog open={dialogOpen} onClose={closeDialog} title={`Analysis: ${selectedTicker ?? ""}`}>
        <div className="p-6 md:p-10 space-y-6">
          {/* Profile (shown while loading) */}
          {loading && profile && !report && (
            <CompanyProfileCard profile={profile} />
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex items-center justify-center gap-4 py-8 animate-fade-in">
              <AgentAvatar active />
              <div className="text-sm text-muted-foreground animate-glow-pulse">
                Analysing {selectedTicker}...
              </div>
            </div>
          )}

          {/* Streaming text preview */}
          {loading && streamingText && (
            <div className="rounded-lg border bg-card/50 p-6 animate-fade-in">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Live Analysis
              </div>
              <div className="text-sm leading-relaxed space-y-2 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_p]:my-1 [&_strong]:font-semibold opacity-70">
                <ReactMarkdown>{streamingText}</ReactMarkdown>
              </div>
            </div>
          )}

          {/* Error state */}
          {error && (
            <div className="animate-fade-in">
              <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
                {error}
              </div>
            </div>
          )}

          {/* Report */}
          {report && selectedTicker && (
            <div className={`transition-all duration-500 ${reportVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}`}>
              <ReportViewer ticker={selectedTicker} report={report} />
            </div>
          )}
        </div>
      </Dialog>

      {/* Sidebar */}
      {sidebarVisible && (loading || error || report) && (
        <AgentActivitySidebar steps={steps} />
      )}

      <DemoPanel
        invocations={invocations}
        visible={demoVisible}
        onToggle={() => setDemoVisible((v) => !v)}
      />
    </div>
  );
}
