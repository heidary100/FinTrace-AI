"use client";

import { cn } from "@/lib/utils";
import { Check, X, Loader2, Timer, Target, HelpCircle } from "lucide-react";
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
  reason: string;
}

const MISSIONS: Record<string, MissionDef> = {
  "fetch-data": {
    label: "Extract Financial Data",
    objective: "Retrieve Revenue, Net Income, Assets, Liabilities, and Cash Flow from the latest SEC 10-K filing.",
    reason: "Required to calculate growth rates, profitability ratios, leverage metrics, and cash flow adequacy.",
  },
  "compute-ratios": {
    label: "Compute Financial Ratios",
    objective: "Calculate Net Profit Margin, Return on Assets, Return on Equity, Debt-to-Equity, and Operating Cash Flow Ratio.",
    reason: "Ratios normalize raw accounting data into comparable metrics that reveal operational efficiency and financial stability.",
  },
  "analyze-trends": {
    label: "Analyze Growth & Risks",
    objective: "Compute year-over-year growth, compound annual growth rates (CAGR), and detect anomalies across reporting periods.",
    reason: "Identifies revenue momentum, margin compression, rising leverage, and cash flow deterioration over time.",
  },
  "generate-report": {
    label: "Generate Investment Report",
    objective: "Synthesize all computed metrics, ratios, trends, and risk signals into a structured evidence-backed analysis.",
    reason: "Transforms quantitative data into actionable investment intelligence with transparent methodology and SEC citations.",
  },
};

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`;
  return `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`;
}

function statusConfig(status: string) {
  switch (status) {
    case "completed":
      return {
        icon: Check,
        iconClass: "text-emerald-400",
        borderClass: "border-emerald-500/40",
        bgClass: "bg-emerald-500/8",
        label: "Completed",
      };
    case "error":
      return {
        icon: X,
        iconClass: "text-red-400",
        borderClass: "border-red-500/40",
        bgClass: "bg-red-500/8",
        label: "Failed",
      };
    case "in-progress":
      return {
        icon: Loader2,
        iconClass: "text-blue-400",
        borderClass: "border-blue-500/40",
        bgClass: "bg-blue-500/8",
        label: "In Progress",
      };
    default:
      return {
        icon: HelpCircle,
        iconClass: "text-muted-foreground/30",
        borderClass: "border-white/[0.04]",
        bgClass: "bg-transparent",
        label: "Pending",
      };
  }
}

export function ExecutionTimeline({ steps, invocations, loading }: MissionTimelineProps) {
  const completedSteps = steps.filter((s) => s.status === "completed").length;
  const hasErrors = steps.some((s) => s.status === "error");

  const totalDuration = invocations
    .filter((i) => i.durationMs > 0)
    .reduce((sum, i) => sum + i.durationMs, 0);

  return (
    <div className="space-y-1">
      <div className="relative">
        {/* Vertical connecting line */}
        <div className="absolute left-[15px] top-3 bottom-3 w-px bg-white/[0.06]" />

        <div className="space-y-1">
          {steps.map((step, i) => {
            const mission = MISSIONS[step.id];
            if (!mission) {
              // Fallback for unknown steps
              return (
                <div key={step.id ?? i} className="relative flex items-start gap-3 py-1.5">
                  <div className={cn(
                    "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border",
                    statusConfig(step.status).borderClass,
                    statusConfig(step.status).bgClass,
                  )}>
                    {(() => {
                      const Cfg = statusConfig(step.status);
                      const Icon = Cfg.icon;
                      return <Icon className={cn("size-3.5", Cfg.iconClass)} />;
                    })()}
                  </div>
                  <div className="min-w-0 flex-1 pt-1">
                    <span className="text-xs font-medium text-foreground/70">{step.label}</span>
                  </div>
                </div>
              );
            }

            const cfg = statusConfig(step.status);
            const Icon = cfg.icon;
            const isActive = step.status === "in-progress";

            return (
              <div key={step.id} className="relative flex items-start gap-3 py-1.5">
                {/* Status indicator */}
                <div className={cn(
                  "relative z-10 flex size-[30px] shrink-0 items-center justify-center rounded-full border",
                  cfg.borderClass, cfg.bgClass,
                  isActive && "ring-2 ring-blue-500/25",
                )}>
                  <Icon className={cn("size-3.5", cfg.iconClass, isActive && "animate-spin")} />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1 pt-0.5 space-y-0.5">
                  {/* Title + Status */}
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "text-xs font-semibold",
                      isActive ? "text-blue-300" : "text-foreground/80",
                    )}>
                      {mission.label}
                    </span>
                    <span className={cn(
                      "text-[10px] font-medium",
                      step.status === "completed" && "text-emerald-400/60",
                      step.status === "error" && "text-red-400/60",
                      isActive && "text-blue-400/60",
                      step.status === "pending" && "text-muted-foreground/30",
                    )}>
                      {cfg.label}
                    </span>
                  </div>

                  {/* Objective */}
                  <div className="flex items-start gap-1.5">
                    <Target className="size-3 shrink-0 text-muted-foreground/30 mt-0.5" />
                    <span className="text-[11px] text-muted-foreground/50 leading-relaxed">
                      {mission.objective}
                    </span>
                  </div>

                  {/* Reason */}
                  <div className="flex items-start gap-1.5">
                    <HelpCircle className="size-3 shrink-0 text-muted-foreground/30 mt-0.5" />
                    <span className="text-[11px] text-muted-foreground/40 leading-relaxed">
                      {mission.reason}
                    </span>
                  </div>

                  {/* Duration */}
                  {(step.durationMs != null || isActive) && (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      <Timer className="size-3 shrink-0 text-muted-foreground/30" />
                      {step.durationMs != null ? (
                        <span className="text-[10px] text-muted-foreground/50 font-mono">
                          {formatDuration(step.durationMs)}
                        </span>
                      ) : (
                        <span className="text-[10px] text-blue-400/50 animate-pulse font-mono">
                          measuring...
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Summary bar */}
      {!loading && steps.length > 0 && (
        <div className="flex items-center gap-3 pt-2 pb-1">
          <div className="h-px flex-1 bg-white/[0.04]" />
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground/40">
            <span className="font-medium text-foreground/60">{completedSteps}/{steps.length} missions</span>
            {totalDuration > 0 && (
              <span className="font-mono">{formatDuration(totalDuration)} total</span>
            )}
            {hasErrors && <span className="text-red-400/50">· errors</span>}
          </div>
          <div className="h-px flex-1 bg-white/[0.04]" />
        </div>
      )}
    </div>
  );
}
