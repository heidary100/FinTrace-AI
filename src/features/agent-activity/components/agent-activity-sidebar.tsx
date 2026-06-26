"use client";

import { useMemo } from "react";
import { Check, Loader2, X, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityStep, StepStatus } from "@/types/agent-activity";

interface AgentActivitySidebarProps {
  steps: ActivityStep[];
}

function relativeTime(ms: number | undefined): string {
  if (!ms) return "";
  const diff = Date.now() - ms;
  if (diff < 3000) return "just now";
  if (diff < 60000) return `${Math.floor(diff / 1000)}s ago`;
  return `${Math.floor(diff / 60000)}m ago`;
}

function StatusIcon({ status }: { status: StepStatus }) {
  switch (status) {
    case "completed":
      return (
        <div className="flex size-5 items-center justify-center rounded-full bg-emerald-500 animate-check-in">
          <Check className="size-3 text-white" strokeWidth={3} />
        </div>
      );
    case "in-progress":
      return (
        <div className="flex size-5 items-center justify-center rounded-full bg-sky-500">
          <Loader2 className="size-3 text-white animate-spin" strokeWidth={3} />
        </div>
      );
    case "error":
      return (
        <div className="flex size-5 items-center justify-center rounded-full bg-red-500 animate-check-in">
          <X className="size-3 text-white" strokeWidth={3} />
        </div>
      );
    case "pending":
      return (
        <div className="flex size-5 items-center justify-center rounded-full border-2 border-muted-foreground/30">
          <Circle className="size-1.5 text-muted-foreground/50" />
        </div>
      );
  }
}

function statusColor(status: StepStatus): string {
  switch (status) {
    case "completed": return "text-emerald-400";
    case "in-progress": return "text-sky-400";
    case "error": return "text-red-400";
    case "pending": return "text-muted-foreground";
  }
}

export function AgentActivitySidebar({ steps }: AgentActivitySidebarProps) {
  const hasRunning = useMemo(
    () => steps.some((s) => s.status === "in-progress"),
    [steps],
  );

  return (
    <aside className="w-full lg:w-80 lg:border-l lg:bg-card/60 lg:backdrop-blur-xl overflow-y-auto flex-shrink-0">
      <div className="sticky top-0 z-10 border-b bg-card/80 backdrop-blur-xl px-4 py-3">
        <div className="flex items-center gap-2">
          <span
            className={cn(
              "size-2 rounded-full",
              hasRunning ? "bg-sky-500 animate-pulse" : "bg-emerald-500",
            )}
          />
          <span className="text-sm font-semibold">Agent Activity</span>
          <span className="ml-auto text-xs text-muted-foreground tabular-nums">
            {steps.length}
          </span>
        </div>
      </div>

      <div className="px-4 py-3 space-y-1 max-h-[calc(100vh-7rem)] overflow-y-auto">
        {steps.length === 0 && (
          <p className="text-xs text-muted-foreground italic py-2">
            Waiting for agent to start...
          </p>
        )}

        {steps.map((step, index) => (
          <div
            key={step.id}
            className={cn(
              "flex items-start gap-3 py-2 border-b border-border/30 last:border-0",
              "animate-slide-up",
            )}
            style={{ animationDelay: `${index * 40}ms` }}
          >
            <div className="mt-0.5 shrink-0">
              <StatusIcon status={step.status} />
            </div>
            <div className="min-w-0 flex-1">
              <p className={cn("text-sm font-medium leading-snug", statusColor(step.status))}>
                {step.label}
              </p>
              {step.details && (
                <p className="text-xs text-muted-foreground leading-snug mt-0.5">
                  {step.details}
                </p>
              )}
            </div>
            <span className="text-[10px] text-muted-foreground/60 tabular-nums shrink-0 mt-0.5">
              {relativeTime(step.timestamp)}
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
}
