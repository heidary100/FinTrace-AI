"use client";

import { useState, useRef, useCallback } from "react";
import ReactMarkdown from "react-markdown";
import { toast } from "sonner";
import { COMPANIES } from "@/types";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { AgentEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";
import { CompanyButton } from "./company-button";
import { AgentActivitySidebar } from "@/features/agent-activity";
import { ReportViewer } from "@/features/report-viewer";
import { CompanyProfileCard } from "@/features/company-profile";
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
        let finalReport: AgentReport | null = null;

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
              } else if (data.type === "text-delta") {
                const ev = data as Extract<AgentEvent, { type: "text-delta" }>;
                setStreamingText((prev) => prev + ev.text);
              } else if (data.type === "report") {
                finalReport = data.report as AgentReport;
              } else if (data.type === "error") {
                throw new Error(data.error);
              }
            } catch (e) {
              if (e instanceof Error && !(e instanceof SyntaxError)) throw e;
            }
          }
        }

        if (!finalReport) throw new Error("No report received");
        return finalReport;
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
      <section className="flex flex-col items-center flex-1 px-6 py-16 sm:py-24 min-w-0">
        <div className="max-w-2xl mx-auto text-center space-y-8 w-full">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl bg-gradient-to-b from-foreground to-foreground/70 bg-clip-text text-transparent">
            Financial Intelligence Agent
          </h1>
          <p className="text-lg text-muted-foreground max-w-lg mx-auto">
            Analyze SEC filings using an autonomous AI agent.
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4">
            {COMPANIES.map((company) => (
              <CompanyButton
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
    </div>
  );
}
