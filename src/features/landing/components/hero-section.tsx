"use client";

import { useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { COMPANIES } from "@/types";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent, ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { CompanyCard } from "./company-card";
import { AgentActivitySidebar } from "@/features/agent-activity";
import { ReportViewer } from "@/features/report-viewer";
import { CompanyProfileCard } from "@/features/company-profile";
import { DemoPanel } from "@/features/demo-panel";
import { AgentAvatar } from "@/features/layout";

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
  const abortRef = useRef<AbortController | null>(null);

  const handleSelect = useCallback(async (ticker: string) => {
    abortRef.current?.abort();
    setSelectedTicker(ticker);
    setReport(null);
    setError(null);
    setStreamingText("");
    setReportVisible(false);
    setSteps([]);
    setProfile(null);
    setInvocations([]);
    setSidebarVisible(true);
    setLoading(true);

    // Fetch company profile
    try {
      const profileRes = await fetch(`/api/company?ticker=${encodeURIComponent(ticker)}`);
      if (profileRes.ok) {
        const p = await profileRes.json();
        if (!p.error) setProfile(p);
      }
    } catch {
      // profile fetch is best-effort
    }

    toast.promise(
      (async () => {
        const controller = new AbortController();
        abortRef.current = controller;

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
        const partialReport = {
          company: ticker.toUpperCase(),
          ticker: ticker.toUpperCase(),
          filingDate: "Unknown",
          companySnapshot: "",
          executiveSummary: "",
          businessOverview: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          revenueAnalysis: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          profitability: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          liquidity: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          debtAnalysis: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          growth: { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> },
          riskFactors: [] as string[],
          keyRatios: {} as Record<string, { value: string; interpretation: string }>,
          strengths: [] as Array<{ conclusion: string; evidence: Array<{ source: string; data: string; calculation: string }> }>,
          weaknesses: [] as Array<{ conclusion: string; evidence: Array<{ source: string; data: string; calculation: string }> }>,
          recommendation: { verdict: "hold" as const, rationale: "" },
          confidenceScore: { score: 0, reasoning: "" },
        } as AgentReport;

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
                  const next = { ...(prev ?? partialReport) };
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
                // streaming text still emitted, but sections are the primary output
              } else if (data.type === "tool-invocation") {
                setInvocations((prev) => [...prev, data as ToolInvocationEvent]);
              } else if (data.type === "error") {
                throw new Error(data.error);
              }
            } catch (e) {
              if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
            }
          }
        }

        return partialReport;
      })(),
      {
        loading: `Analysing ${ticker.toUpperCase()}...`,
        success: (report) => {
          setReport(report as AgentReport);
          setLoading(false);
          setStreamingText("");
          setTimeout(() => setReportVisible(true), 100);
          return `Analysis for ${(report as AgentReport).company} complete`;
        },
        error: (err) => {
          const message = err instanceof Error ? err.message : "Analysis failed";
          setError(message);
          setLoading(false);
          setStreamingText("");
          return message;
        },
      },
    );
  }, []);

  return (
    <div className="flex flex-1">
      {/* Main content */}
      <section className="flex flex-col flex-1 px-6 py-16 sm:py-20 min-w-0">
        {/* Company Selection */}
        <div className="max-w-6xl mx-auto w-full">
          <div className="text-center mb-10">
            <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Company Selection
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight mt-2">
              Select a Company to Analyze
            </h2>
            <p className="text-sm text-muted-foreground mt-2">
              Each analysis retrieves the latest SEC 10-K filing and produces a structured report.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {COMPANIES.map((company) => (
              <CompanyCard
                key={company.ticker}
                company={company}
                onSelect={handleSelect}
                disabled={loading}
                isSelected={selectedTicker === company.ticker}
              />
            ))}
          </div>
        </div>

        {profile && !report && (
          <div className="mt-12 max-w-2xl w-full mx-auto">
            <CompanyProfileCard profile={profile} />
          </div>
        )}

        {loading && (
          <div className="mt-12 max-w-lg w-full mx-auto space-y-6 animate-fade-in">
            <div className="flex items-center justify-center gap-4">
              <AgentAvatar active />
              <div className="text-sm text-muted-foreground animate-glow-pulse">
                Analysing {selectedTicker}...
              </div>
            </div>
          </div>
        )}

        {streamingText && loading && (
          <div className="mt-8 max-w-3xl w-full mx-auto">
            <div className="rounded-lg border bg-card/50 p-6 animate-fade-in">
              <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
                Live Preview
              </div>
              <div className="text-sm leading-relaxed space-y-2 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_p]:my-1 [&_strong]:font-semibold opacity-70">
                <ReactMarkdown>{streamingText}</ReactMarkdown>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="mt-12 max-w-lg w-full mx-auto animate-fade-in">
            <div className="rounded-lg border border-red-500/20 bg-red-500/5 p-4 text-sm text-red-400">
              {error}
            </div>
          </div>
        )}

        {report && (
          <div
            className={`mt-12 max-w-4xl w-full mx-auto transition-all duration-500 ${
              reportVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"
            }`}
          >
            <ReportViewer ticker={selectedTicker ?? ""} report={report} />
          </div>
        )}
      </section>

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
