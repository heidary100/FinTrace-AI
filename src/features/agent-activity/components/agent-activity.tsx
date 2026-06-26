"use client";

import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import type { AgentActivityProps, StepStatus } from "@/types/agent-activity";

const statusConfig: Record<
  StepStatus,
  { icon: React.ReactNode; ring: string; line: string; label: string }
> = {
  completed: {
    icon: (
      <div className="flex size-5 items-center justify-center rounded-full bg-emerald-500 animate-check-in">
        <Check className="size-3 text-white" strokeWidth={3} />
      </div>
    ),
    ring: "ring-emerald-500/30",
    line: "bg-emerald-500/40",
    label: "text-emerald-400",
  },
  "in-progress": {
    icon: (
      <div className="flex size-5 items-center justify-center rounded-full bg-sky-500">
        <Loader2 className="size-3 text-white animate-spin" strokeWidth={3} />
      </div>
    ),
    ring: "ring-sky-500/30",
    line: "bg-muted-foreground/20",
    label: "text-sky-400",
  },
  pending: {
    icon: (
      <div className="flex size-5 items-center justify-center rounded-full border-2 border-muted-foreground/30" />
    ),
    ring: "ring-transparent",
    line: "bg-muted-foreground/20",
    label: "text-muted-foreground",
  },
  error: {
    icon: (
      <div className="flex size-5 items-center justify-center rounded-full bg-red-500 animate-check-in">
        <X className="size-3 text-white" strokeWidth={3} />
      </div>
    ),
    ring: "ring-red-500/30",
    line: "bg-red-500/40",
    label: "text-red-400",
  },
};

export function AgentActivity({ steps, title }: AgentActivityProps) {
  return (
    <Card className="w-full">
      {title && (
        <CardHeader>
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      )}
      <CardContent className="px-0">
        <ol className="relative">
          {steps.map((step, index) => {
            const cfg = statusConfig[step.status];
            const isLast = index === steps.length - 1;

            return (
              <li
                key={step.id}
                className={cn(
                  "relative flex items-start gap-4 pl-10 pb-8 last:pb-0",
                  "animate-slide-up",
                )}
                style={{ animationDelay: `${index * 80}ms` }}
              >
                <div className="absolute left-[18px] flex flex-col items-center">
                  {cfg.icon}
                  {!isLast && (
                    <div
                      className={cn(
                        "mt-1 w-px flex-1 min-h-6",
                        cfg.line,
                      )}
                    />
                  )}
                </div>

                <div className="flex flex-col gap-0.5 pt-0.5 min-w-0">
                  <span
                    className={cn(
                      "text-sm font-medium leading-tight",
                      step.status === "completed" && "text-foreground",
                      step.status === "in-progress" && "text-sky-400",
                      step.status === "pending" && "text-muted-foreground",
                      step.status === "error" && "text-red-400",
                    )}
                  >
                    {step.label}
                  </span>
                  {step.details && (
                    <span className="text-xs text-muted-foreground leading-tight">
                      {step.details}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
