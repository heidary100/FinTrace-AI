"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Bug, ChevronDown, ChevronRight, X, Check, AlertTriangle, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { AgentReport } from "@/agents/framework";
import type { CompanyProfile } from "@/services/company-profile";

interface DevDiagnosticsProps {
  selectedTicker: string | null;
  loading: boolean;
  error: string | null;
  report: AgentReport | null;
  profile: CompanyProfile | null;
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  totalDurationMs: number;
}

/* ─── Only compiles in development ─────────────── */

export function DevDiagnostics(props: DevDiagnosticsProps) {
  if (process.env.NODE_ENV !== "development") return null;
  return <DiagnosticsPanel {...props} />;
}

/* ─── Panel ────────────────────────────────────── */

function DiagnosticsPanel({
  selectedTicker, loading, error, report, profile, steps, invocations, totalDurationMs,
}: DevDiagnosticsProps) {
  const [open, setOpen] = useState(false);
  const renderCount = useRef(0);
  renderCount.current += 1;

  // Track mount time
  const mountTime = useRef(Date.now());

  // Collect diagnostics
  const diagnostics = buildDiagnostics({
    selectedTicker, loading, error, report, profile, steps, invocations, totalDurationMs,
    renderCount: renderCount.current,
    mountTime: mountTime.current,
  });

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-4 right-4 z-50 flex size-8 items-center justify-center rounded-full bg-amber-500/20 border border-amber-500/30 text-amber-400/70 hover:bg-amber-500/30 transition-colors"
        title="Developer Diagnostics"
        aria-label="Open diagnostics"
      >
        <Bug className="size-3.5" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-50 w-80 sm:w-96 max-h-[70vh] rounded-xl border border-amber-500/30 bg-[#0a0a0f]/95 backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-amber-500/20 bg-amber-500/[0.03]">
        <div className="flex items-center gap-2">
          <Bug className="size-3.5 text-amber-400/70" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-amber-400/60">Developer Diagnostics</span>
          {error && <span className="size-2 rounded-full bg-red-400 animate-pulse" />}
        </div>
        <button onClick={() => setOpen(false)} className="p-0.5 rounded hover:bg-white/[0.06] transition-colors text-muted-foreground/40 hover:text-foreground/60">
          <X className="size-3" />
        </button>
      </div>

      {/* Body */}
      <div className="overflow-y-auto p-3 space-y-2 text-[10px] font-mono">
        <Section title="Session" data={diagnostics.session} />
        <Section title="Pipeline" data={diagnostics.pipeline} />
        <Section title="API & Network" data={diagnostics.api} />
        <Section title="Data Completeness" data={diagnostics.data} />
        {error && <Section title="Errors" data={diagnostics.errors} />}
      </div>

      {/* Footer */}
      <div className="px-3 py-1.5 border-t border-amber-500/10 text-[8px] text-muted-foreground/30">
        Render #{renderCount.current} · Mounted {Math.round((Date.now() - mountTime.current) / 1000)}s ago · Dev Mode
      </div>
    </div>
  );
}

/* ─── Section ──────────────────────────────────── */

function Section({ title, data }: { title: string; data: Record<string, string> }) {
  const entries = Object.entries(data).filter(([_, v]) => v !== undefined && v !== null && v !== "");
  if (entries.length === 0) return null;
  return (
    <div>
      <div className="text-[9px] font-semibold uppercase tracking-widest text-amber-400/40 mb-1">{title}</div>
      <div className="space-y-0.5">
        {entries.map(([key, value]) => (
          <Row key={key} label={key} value={value} />
        ))}
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string | boolean }) {
  const isGood = value === true || value === "ok" || value === "connected" || value === "resolved" || value === "complete";
  const isBad = value === false || value === "error" || value === "failed" || value === "disconnected" || (typeof value === "string" && value.startsWith("ERROR"));
  const icon = isGood ? <Check className="size-2.5 text-emerald-400/60 shrink-0" /> : isBad ? <AlertTriangle className="size-2.5 text-red-400/60 shrink-0" /> : <div className="size-2.5 shrink-0" />;
  return (
    <div className="flex items-center gap-1.5">
      {icon}
      <span className="text-muted-foreground/50 w-24 shrink-0 truncate">{label}</span>
      <span className={cn(
        "truncate text-foreground/60",
        isGood && "text-emerald-400/60",
        isBad && "text-red-400/60",
      )}>{String(value)}</span>
    </div>
  );
}

/* ─── Diagnostics builder ──────────────────────── */

interface Diagnostics {
  session: Record<string, string>;
  pipeline: Record<string, string>;
  api: Record<string, string>;
  data: Record<string, string>;
  errors: Record<string, string>;
}

function buildDiagnostics({
  selectedTicker, loading, error, report, profile, steps, invocations, totalDurationMs, renderCount, mountTime,
}: DevDiagnosticsProps & { renderCount: number; mountTime: number }): Diagnostics {
  const route = typeof window !== "undefined" ? window.location.pathname + window.location.search : "ssr";

  // Pipeline stage
  const activeStep = steps.find((s) => s.status === "in-progress");
  const lastCompleted = [...steps].reverse().find((s) => s.status === "completed");
  const currentStage = activeStep?.label ?? lastCompleted?.label ?? "idle";

  // API status
  const fetchStep = steps.find((s) => s.id === "fetch-data");
  const secStatus = fetchStep ? (fetchStep.status === "completed" ? "ok" : fetchStep.status === "error" ? "error" : fetchStep.status) : "pending";

  const llmStep = steps.find((s) => s.id === "generate-report");
  const llmStatus = llmStep ? (llmStep.status === "completed" ? "complete" : llmStep.status === "error" ? "error" : llmStep.status) : "pending";

  // Data completeness
  const sections = report ? {
    executiveSummary: (report.executiveSummary?.length ?? 0) > 0,
    revenueAnalysis: (report.revenueAnalysis?.conclusion?.length ?? 0) > 0,
    profitability: (report.profitability?.conclusion?.length ?? 0) > 0,
    liquidity: (report.liquidity?.conclusion?.length ?? 0) > 0,
    debtAnalysis: (report.debtAnalysis?.conclusion?.length ?? 0) > 0,
    growth: (report.growth?.conclusion?.length ?? 0) > 0,
    riskFactors: (report.riskFactors?.length ?? 0) > 0,
    recommendation: (report.recommendation?.rationale?.length ?? 0) > 0,
  } : {};

  const availableCount = Object.values(sections).filter(Boolean).length;

  // Tool invocations
  const toolCount = invocations.length;
  const failedTools = invocations.filter((i) => i.status === "error").length;

  return {
    session: {
      Route: route,
      Company: selectedTicker ?? "—",
      "Render Count": `#${renderCount}`,
      Uptime: `${Math.round((Date.now() - mountTime) / 1000)}s`,
      "Window Size": typeof window !== "undefined" ? `${window.innerWidth}×${window.innerHeight}` : "—",
    },
    pipeline: {
      Loading: loading ? "true" : "false",
      "Current Stage": currentStage,
      "Steps Completed": `${steps.filter((s) => s.status === "completed").length}/${steps.length}`,
      "Steps Failed": String(steps.filter((s) => s.status === "error").length),
      Duration: totalDurationMs > 0 ? `${totalDurationMs}ms` : "—",
    },
    api: {
      Analyzer: profile ? "connected" : "pending",
      SEC: secStatus,
      LLM: llmStatus,
      "Tool Calls": `${toolCount} (${failedTools > 0 ? `${failedTools} failed` : "0 failed"})`,
      "Cache TTL": "600s (10 min)",
    },
    data: {
      Profile: profile ? "loaded" : "pending",
      "Report Sections": `${availableCount}/8 available`,
      Concepts: report ? String(Object.keys(sections).length) : "—",
      Evidence: report ? String(
        [...report.businessOverview.evidence, ...report.revenueAnalysis.evidence].length
      ) : "—",
      Error: error ?? "none",
    },
    errors: error ? {
      "Latest Error": error,
      "Error Time": new Date().toLocaleTimeString(),
      "Error Count": "1",
    } : {},
  };
}
