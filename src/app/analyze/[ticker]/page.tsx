"use client";

import { Suspense, useState, useRef, useCallback, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent, ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { FinancialIntelligenceWorkspace } from "@/components/ui/financial-intelligence-workspace";

/* ─── Analysis Content ────────────────── */

function makeEmptyReport(ticker: string): AgentReport {
  const empty = { conclusion: "", evidence: [] as Array<{ source: string; data: string; calculation: string }> };
  return {
    company: ticker.toUpperCase(), ticker: ticker.toUpperCase(), filingDate: "Unknown",
    companySnapshot: "", executiveSummary: "",
    businessOverview: empty, revenueAnalysis: empty, profitability: empty,
    liquidity: empty, debtAnalysis: empty, growth: empty,
    riskFactors: [], keyRatios: {},
    strengths: [], weaknesses: [],
    recommendation: { verdict: "hold", rationale: "" },
    confidenceScore: { score: 0, reasoning: "" },
  };
}

function PageContent({ params }: { params: Promise<{ ticker: string }> }) {
  const ticker = use(params).ticker.toUpperCase();
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [steps, setSteps] = useState<ActivityStep[]>([]);
  const [report, setReport] = useState<AgentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<CompanyProfile | null>(null);
  const [invocations, setInvocations] = useState<ToolInvocationEvent[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  const startAnalysis = useCallback(async (tkr: string) => {
    abortRef.current?.abort();
    setReport(null);
    setError(null);
    setSteps([]);
    setProfile(null);
    setInvocations([]);
    setLoading(true);

    try {
      const profileRes = await fetch(`/api/company?ticker=${encodeURIComponent(tkr)}`);
      if (profileRes.ok) { const p = await profileRes.json(); if (!p.error) setProfile(p); }
    } catch { /* best-effort */ }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/analyze", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker: tkr }), signal: controller.signal,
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
                  const durationMs = ev.status === "completed" || ev.status === "error" ? now - startedAt : undefined;
                  return prev.map((s) => s.id === ev.id ? { ...s, status: ev.status, details: ev.details, timestamp: now, durationMs } : s);
                }
                return [...prev, { id: ev.id, label: ev.label, status: ev.status, details: ev.details, timestamp: now, startedAt: now }];
              });
            } else if (data.type === "section") {
              const { section, ...payload } = data.data as Record<string, unknown>;
              setReport((prev) => {
                const next = { ...(prev ?? makeEmptyReport(tkr)) };
                switch (section) {
                  case "companySnapshot": next.companySnapshot = String(payload.content ?? ""); break;
                  case "executiveSummary": next.executiveSummary = String(payload.content ?? ""); break;
                  case "businessOverview": case "revenueAnalysis": case "profitability": case "liquidity": case "debtAnalysis": case "growth":
                    (next as Record<string, unknown>)[section as string] = { conclusion: String(payload.conclusion ?? ""), evidence: Array.isArray(payload.evidence) ? payload.evidence : [] }; break;
                  case "riskFactors": next.riskFactors = Array.isArray(payload.items) ? payload.items as string[] : []; break;
                  case "keyRatios": next.keyRatios = (typeof payload.ratios === "object" && payload.ratios !== null ? payload.ratios : {}) as Record<string, { value: string; interpretation: string }>; break;
                  case "strengths": next.strengths = Array.isArray(payload.items) ? (payload.items as Record<string, unknown>[]).map((s: Record<string, unknown>) => ({ conclusion: String(s.conclusion ?? ""), evidence: Array.isArray(s.evidence) ? s.evidence : [] })) : []; break;
                  case "weaknesses": next.weaknesses = Array.isArray(payload.items) ? (payload.items as Record<string, unknown>[]).map((w: Record<string, unknown>) => ({ conclusion: String(w.conclusion ?? ""), evidence: Array.isArray(w.evidence) ? w.evidence : [] })) : []; break;
                  case "recommendation": next.recommendation = { verdict: (["strong-buy","buy","hold","sell","strong-sell"].includes(payload.verdict as string) ? payload.verdict as AgentReport["recommendation"]["verdict"] : "hold"), rationale: String(payload.rationale ?? "") }; break;
                  case "confidenceScore": next.confidenceScore = { score: typeof payload.score === "number" ? Math.max(0, Math.min(1, payload.score)) : 0, reasoning: String(payload.reasoning ?? "") }; break;
                }
                return next;
              });
            } else if (data.type === "tool-invocation") {
              setInvocations((prev) => [...prev, data as ToolInvocationEvent]);
            } else if (data.type === "error") {
              throw new Error(data.error);
            }
          } catch (e) {
            if (e instanceof Error && !(e instanceof SyntaxError)) {
              if (e.name === "AbortError") return;
              throw e;
            }
          }
        }
      }
      setLoading(false);
      toast.success(`Analysis for ${tkr.toUpperCase()} complete`);
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      const message = err instanceof Error ? err.message : "Analysis failed";
      setError(message);
      setLoading(false);
      toast.error(message);
    }
  }, []);

  useEffect(() => {
    startAnalysis(ticker);
  }, [ticker, startAnalysis]);

  const totalDurationMs = invocations.filter((i) => i.durationMs > 0).reduce((sum, i) => sum + i.durationMs, 0);

  return (
    <ErrorBoundary>
      <FinancialIntelligenceWorkspace
        steps={steps}
        invocations={invocations}
        loading={loading}
        report={report}
        profile={profile}
        selectedTicker={ticker}
        totalDurationMs={totalDurationMs}
        error={error}
        onClose={() => router.push("/")}
      />
    </ErrorBoundary>
  );
}

/* ─── Suspense loading fallback ──────── */

function LoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0f]">
      <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary/60 mx-auto mb-4" />
      <p className="text-sm text-muted-foreground/50">Loading analysis workspace...</p>
    </div>
  );
}

/* ─── Page Export — Suspense wrapper isolates use() suspension ──── */

export default function AnalyzePage({ params }: { params: Promise<{ ticker: string }> }) {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <PageContent params={params} />
    </Suspense>
  );
}
