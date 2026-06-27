"use client";

import { cn } from "@/lib/utils";
import { Check, X, Clock, Loader2 } from "lucide-react";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";

interface ExecutionTimelineProps {
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  loading: boolean;
}

function statusIcon(status: string, className?: string) {
  switch (status) {
    case "completed":
      return <Check className={cn("size-3.5 text-emerald-400", className)} />;
    case "error":
      return <X className={cn("size-3.5 text-red-400", className)} />;
    case "in-progress":
      return <Loader2 className={cn("size-3.5 text-blue-400 animate-spin", className)} />;
    default:
      return <Clock className={cn("size-3.5 text-muted-foreground/40", className)} />;
  }
}

const stepColors: Record<string, string> = {
  completed: "border-emerald-500/50 bg-emerald-500/10",
  error: "border-red-500/50 bg-red-500/10",
  "in-progress": "border-blue-500/50 bg-blue-500/10",
  pending: "border-muted-foreground/20 bg-muted/20",
};

export function ExecutionTimeline({ steps, invocations, loading }: ExecutionTimelineProps) {
  const activeStepIndex = steps.findIndex((s) => s.status === "in-progress");
  const completedSteps = steps.filter((s) => s.status === "completed").length;
  const hasErrors = steps.some((s) => s.status === "error");

  const totalInvocationTime = invocations
    .filter((i) => i.durationMs > 0)
    .reduce((sum, i) => sum + i.durationMs, 0);

  return (
    <div className="space-y-1">
      {/* Steps timeline */}
      <div className="relative">
        {/* Vertical connecting line */}
        <div className="absolute left-[11px] top-2 bottom-2 w-px bg-white/[0.06]" />

        <div className="space-y-0">
          {steps.map((step, i) => {
            const isRunning = step.status === "in-progress";
            const isLast = i === steps.length - 1;
            return (
              <div key={step.id ?? i} className="relative flex items-start gap-3 py-2">
                {/* Dot */}
                <div
                  className={cn(
                    "relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border",
                    stepColors[step.status] ?? stepColors.pending,
                    isRunning && "ring-2 ring-blue-500/30",
                  )}
                >
                  {statusIcon(step.status)}
                </div>
                {/* Content */}
                <div className="min-w-0 flex-1 pt-0.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "text-xs font-medium",
                        isRunning ? "text-blue-300" : "text-foreground/70",
                      )}
                    >
                      {step.label}
                    </span>
                    {isRunning && (
                      <span className="text-[10px] text-blue-400/60 animate-pulse">
                        running
                      </span>
                    )}
                  </div>
                  {step.details && (
                    <p className="text-[10px] text-muted-foreground/50 mt-0.5 leading-relaxed">
                      {step.details}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Total summary */}
      {!loading && steps.length > 0 && (
        <div className="flex items-center gap-3 pt-2 pb-1">
          <div className="h-px flex-1 bg-white/[0.04]" />
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground/50">
            <span>{completedSteps}/{steps.length} steps</span>
            {totalInvocationTime > 0 && (
              <span>
                {totalInvocationTime < 1000
                  ? `${totalInvocationTime}ms`
                  : `${(totalInvocationTime / 1000).toFixed(1)}s`}
              </span>
            )}
            {hasErrors && <span className="text-red-400/60">· errors</span>}
          </div>
          <div className="h-px flex-1 bg-white/[0.04]" />
        </div>
      )}
    </div>
  );
}
