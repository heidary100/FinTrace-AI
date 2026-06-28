"use client";

import { cn } from "@/lib/utils";
import { Check, X, Loader2, Timer, Target, Crosshair, Zap } from "lucide-react";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";

interface MissionTimelineProps {
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  loading: boolean;
}

interface MissionDef {
  label: string;
  objective: string;
  purpose: string;
  icon: React.ComponentType<{ className?: string }>;
}

const MISSIONS: Record<string, MissionDef> = {
  "fetch-data": {
    label: "Extract Financial Data",
    objective: "Retrieve Revenue, Net Income, Assets, Liabilities, and Cash Flow from the latest SEC 10-K filing.",
    purpose: "Acquire official regulatory financial statements required for all downstream ratio computation, trend analysis, and risk assessment.",
    icon: Target,
  },
  "compute-ratios": {
    label: "Compute Financial Ratios",
    objective: "Calculate Net Profit Margin, Return on Assets, Return on Equity, Debt-to-Equity, and Operating Cash Flow Ratio.",
    purpose: "Ratios normalize raw accounting data into comparable metrics that reveal operational efficiency and financial stability.",
    icon: Crosshair,
  },
  "analyze-trends": {
    label: "Analyze Growth & Risks",
    objective: "Compute year-over-year growth, compound annual growth rates (CAGR), and detect anomalies across reporting periods.",
    purpose: "Identifies revenue momentum, margin compression, rising leverage, and cash flow deterioration over time.",
    icon: Zap,
  },
  "generate-report": {
    label: "Generate Investment Report",
    objective: "Synthesize all computed metrics, ratios, trends, and risk signals into a structured evidence-backed analysis.",
    purpose: "Transforms quantitative data into actionable investment intelligence with transparent methodology and SEC citations.",
    icon: Timer,
  },
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function statusMeta(status: string) {
  switch (status) {
    case "completed":
      return { icon: Check, color: "emerald", label: "Completed" };
    case "error":
      return { icon: X, color: "red", label: "Failed" };
    case "in-progress":
      return { icon: Loader2, color: "blue", label: "Running" };
    default:
      return { icon: Loader2, color: "muted", label: "Pending" };
  }
}

export function ExecutionTimeline({ steps, invocations, loading }: MissionTimelineProps) {
  const completedSteps = steps.filter((s) => s.status === "completed").length;
  const hasErrors = steps.some((s) => s.status === "error");
  const anyRunning = steps.some((s) => s.status === "in-progress");

  const totalDuration = invocations
    .filter((i) => i.durationMs > 0)
    .reduce((sum, i) => sum + i.durationMs, 0);

  return (
    <div className="space-y-2">
      {/* Phase indicator */}
      {loading && (
        <div className="flex items-center gap-2 px-1 py-1">
          <span className="relative flex size-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-blue-400/40" />
            <span className="relative inline-flex size-2 rounded-full bg-blue-400" />
          </span>
          <span className="text-[10px] font-medium text-blue-400/70 animate-pulse">
            Executing phase {completedSteps + 1} of {steps.length > 0 ? steps.length : "..."}
          </span>
        </div>
      )}

      {/* Timeline */}
      <div className="relative">
        {/* Vertical connecting line */}
        <div className={cn(
          "absolute left-6 top-0 bottom-0 w-px transition-[background-color] duration-700",
          anyRunning ? "bg-gradient-to-b from-blue-500/40 via-blue-500/20 to-white/[0.04]" : "bg-white/[0.06]",
        )} />

        <div className="space-y-3">
          {steps.map((step, i) => {
            const mission = MISSIONS[step.id];
            if (!mission) {
              return (
                <div
                  key={step.id ?? i}
                  className="relative flex items-start gap-4 px-1 py-2 animate-fade-in-up"
                  style={{ animationDelay: `${i * 100}ms`, animationFillMode: "both" }}
                >
                  <div className={cn(
                    "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border",
                    step.status === "completed" && "border-emerald-500/40 bg-emerald-500/10",
                    step.status === "in-progress" && "border-blue-500/40 bg-blue-500/10",
                    step.status === "error" && "border-red-500/40 bg-red-500/10",
                    step.status === "pending" && "border-white/[0.04] bg-transparent",
                  )}>
                    {step.status === "completed" ? (
                      <Check className="size-3.5 text-emerald-400" />
                    ) : step.status === "in-progress" ? (
                      <Loader2 className="size-3.5 text-blue-400 animate-spin" />
                    ) : step.status === "error" ? (
                      <X className="size-3.5 text-red-400" />
                    ) : (
                      <div className="size-2 rounded-full bg-muted-foreground/20" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1 pt-1">
                    <span className="text-xs font-medium text-foreground/70">{step.label}</span>
                    {step.details && (
                      <p className="text-[10px] text-muted-foreground/40 mt-0.5">{step.details}</p>
                    )}
                  </div>
                </div>
              );
            }

            const Icon = mission.icon;
            const meta = statusMeta(step.status);
            const StatusIcon = meta.icon;
            const isActive = step.status === "in-progress";
            const isComplete = step.status === "completed";
            const isError = step.status === "error";

            return (
              <div
                key={step.id}
                className={cn(
                  "relative flex items-start gap-4 px-4 py-3 rounded-xl border transition-all duration-500 animate-fade-in-up",
                  isActive && "border-blue-500/20 bg-blue-500/[0.04] shadow-[0_0_20px_-8px_rgba(59,130,246,0.15)]",
                  isComplete && "border-white/[0.06] bg-white/[0.02]",
                  isError && "border-red-500/20 bg-red-500/[0.03]",
                  !isActive && !isComplete && !isError && "border-white/[0.04] bg-white/[0.01]",
                )}
                style={{ animationDelay: `${i * 120}ms`, animationFillMode: "both" }}
              >
                {/* Status indicator */}
                <div className="relative shrink-0">
                  <div className={cn(
                    "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border transition-all duration-500",
                    isComplete && "border-emerald-500/40 bg-emerald-500/10",
                    isActive && "border-blue-500/40 bg-blue-500/10 ring-2 ring-blue-500/25",
                    isError && "border-red-500/40 bg-red-500/10",
                    !isActive && !isComplete && !isError && "border-white/[0.04] bg-white/[0.01]",
                  )}>
                    <StatusIcon className={cn(
                      "size-3.5",
                      isComplete && "text-emerald-400",
                      isActive && "text-blue-400 animate-spin",
                      isError && "text-red-400",
                      !isActive && !isComplete && !isError && "text-muted-foreground/30",
                    )} />
                  </div>
                  {/* Active glow */}
                  {isActive && (
                    <span className="absolute inset-0 z-0 rounded-full bg-blue-400/20 animate-ping" />
                  )}
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1 space-y-2.5">
                  {/* Header: Mission name + status */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Icon className={cn(
                        "size-3.5",
                        isComplete && "text-emerald-400/60",
                        isActive && "text-blue-400/60",
                        isError && "text-red-400/60",
                        !isActive && !isComplete && !isError && "text-muted-foreground/30",
                      )} />
                      <span className={cn(
                        "text-xs font-semibold",
                        isComplete && "text-emerald-400/90",
                        isActive && "text-blue-300",
                        isError && "text-red-400/80",
                        !isActive && !isComplete && !isError && "text-foreground/50",
                      )}>
                        {mission.label}
                      </span>
                      <span className={cn(
                        "text-[9px] font-mono text-muted-foreground/30 hidden sm:inline",
                      )}>
                        {`MISSION ${i + 1}/${steps.length}`}
                      </span>
                    </div>
                    <span className={cn(
                      "text-[10px] font-medium uppercase tracking-wider",
                      isComplete && "text-emerald-400/60",
                      isActive && "text-blue-400/60",
                      isError && "text-red-400/60",
                      !isActive && !isComplete && !isError && "text-muted-foreground/30",
                    )}>
                      {meta.label}
                    </span>
                  </div>

                  {/* Objective */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Target className="size-2.5 text-muted-foreground/30" />
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                        Objective
                      </span>
                    </div>
                    <p className={cn(
                      "text-[12px] leading-relaxed pl-4",
                      isActive ? "text-blue-200/70" : "text-foreground/60",
                    )}>
                      {mission.objective}
                    </p>
                  </div>

                  {/* Purpose */}
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5">
                      <Crosshair className="size-2.5 text-muted-foreground/30" />
                      <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                        Purpose
                      </span>
                    </div>
                    <p className={cn(
                      "text-[11px] leading-relaxed pl-4",
                      isActive ? "text-blue-200/50" : "text-muted-foreground/50",
                    )}>
                      {mission.purpose}
                    </p>
                  </div>

                  {/* Duration + details row */}
                  <div className="flex items-center gap-3 pl-4 pt-0.5">
                    {step.durationMs != null ? (
                      <div className="flex items-center gap-1.5">
                        <Timer className="size-3 text-muted-foreground/30" />
                        <span className={cn(
                          "text-[11px] font-mono tabular-nums",
                          isComplete && "text-emerald-400/60",
                          isActive && "text-blue-400/60",
                          isError && "text-red-400/60",
                          !isActive && !isComplete && !isError && "text-muted-foreground/40",
                        )}>
                          {formatDuration(step.durationMs)}
                        </span>
                      </div>
                    ) : isActive ? (
                      <div className="flex items-center gap-1.5">
                        <Timer className="size-3 text-blue-400/50" />
                        <span className="text-[11px] font-mono text-blue-400/50 animate-pulse tabular-nums">
                          measuring...
                        </span>
                      </div>
                    ) : null}
                    {step.details && (
                      <span className="text-[10px] text-muted-foreground/30 italic">{step.details}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary bar */}
      {!loading && steps.length > 0 && (
        <div className={cn(
          "flex items-center gap-3 pt-2 pb-1 animate-fade-in",
          "animation-delay-300",
        )}>
          <div className="h-px flex-1 bg-white/[0.04]" />
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground/40">
            <span className="font-medium text-foreground/60">{completedSteps}/{steps.length} stages complete</span>
            {totalDuration > 0 && (
              <span className="font-mono tabular-nums">{formatDuration(totalDuration)} total</span>
            )}
            {hasErrors && (
              <span className="text-red-400/50">· errors detected</span>
            )}
          </div>
          <div className="h-px flex-1 bg-white/[0.04]" />
        </div>
      )}
    </div>
  );
}
