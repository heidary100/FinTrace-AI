"use client";

import { useState, useRef, useCallback } from "react";
import { Loader2 } from "lucide-react";
import { COMPANIES } from "@/types";
import type { ActivityStep } from "@/types/agent-activity";
import type { AgentReport } from "@/agents/framework";
import type { ProgressEvent } from "@/agents/financial-agent";
import { CompanyButton } from "./company-button";
import { AgentActivity } from "@/features/agent-activity";
import { ReportViewer } from "@/features/report-viewer";

const INITIAL_STEPS: ActivityStep[] = [
  { id: "planning", label: "Planning analysis", status: "pending" },
  { id: "search", label: "Searching SEC", status: "pending" },
  { id: "download", label: "Downloading filing", status: "pending" },
  { id: "financials", label: "Reading financial statements", status: "pending" },
  { id: "risks", label: "Analyzing risks", status: "pending" },
  { id: "ratios", label: "Calculating ratios", status: "pending" },
  { id: "report", label: "Generating report", status: "pending" },
];

export function HeroSection() {
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [steps, setSteps] = useState<ActivityStep[]>(INITIAL_STEPS);
  const [report, setReport] = useState<AgentReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const handleSelect = useCallback(async (ticker: string) => {
    abortRef.current?.abort();
    setSelectedTicker(ticker);
    setReport(null);
    setError(null);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "pending" as const })));
    setLoading(true);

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
              const ev = data as ProgressEvent;
              setSteps((prev) =>
                prev.map((s) =>
                  s.id === ev.id
                    ? { ...s, status: ev.status, details: ev.details }
                    : s,
                ),
              );
            } else if (data.type === "report") {
              setReport(data.report as AgentReport);
            } else if (data.type === "error") {
              setError(data.error);
            }
          } catch {
            // skip malformed lines
          }
        }
      }
    } catch (err) {
      if (err instanceof Error && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "Analysis failed");
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <section className="flex flex-col items-center flex-1 px-6 py-24">
      <div className="max-w-2xl mx-auto text-center space-y-8 w-full">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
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

      {loading && (
        <div className="mt-12 max-w-lg w-full mx-auto space-y-6">
          <AgentActivity steps={steps} title="Analysis Progress" />
        </div>
      )}

      {error && (
        <div className="mt-12 max-w-lg w-full mx-auto">
          <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-400">
            {error}
          </div>
        </div>
      )}

      {report && !loading && (
        <div className="mt-12 max-w-4xl w-full mx-auto">
          <ReportViewer ticker={selectedTicker ?? ""} report={report} />
        </div>
      )}
    </section>
  );
}
