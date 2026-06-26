"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Check, X, Clock, Braces, Braces as BracesOut, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import type { ToolInvocationEvent } from "@/agents/financial-agent";

interface DemoPanelProps {
  invocations: ToolInvocationEvent[];
  visible: boolean;
  onToggle: () => void;
}

function formatDuration(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function TruncatedJson({ data, maxLen = 120 }: { data: unknown; maxLen?: number }) {
  const str = JSON.stringify(data, null, 2);
  const [expanded, setExpanded] = useState(false);

  if (str.length <= maxLen) {
    return <pre className="text-[10px] font-mono whitespace-pre-wrap break-all text-muted-foreground">{str}</pre>;
  }

  return (
    <div>
      <pre className="text-[10px] font-mono whitespace-pre-wrap break-all text-muted-foreground">
        {expanded ? str : str.slice(0, maxLen) + "…"}
      </pre>
      <button
        onClick={() => setExpanded(!expanded)}
        className="text-[10px] text-primary hover:underline mt-0.5"
      >
        {expanded ? "Collapse" : "Expand"}
      </button>
    </div>
  );
}

export function DemoPanel({ invocations, visible, onToggle }: DemoPanelProps) {
  return (
    <>
      {/* Toggle button */}
      <Button
        variant="outline"
        size="sm"
        onClick={onToggle}
        className="fixed bottom-4 right-4 z-50 gap-2 shadow-lg"
      >
        <Wrench className="size-3.5" />
        <span className="hidden sm:inline">Demo Mode</span>
        <span className={cn(
          "ml-1 size-1.5 rounded-full",
          invocations.length > 0 ? "bg-emerald-500" : "bg-muted-foreground/30",
        )} />
      </Button>

      {/* Panel */}
      {visible && (
        <div className="fixed bottom-14 right-4 z-50 w-[420px] max-w-[calc(100vw-2rem)] max-h-[70vh] animate-slide-up">
          <Card className="shadow-2xl ring-1 ring-border">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Wrench className="size-4 text-muted-foreground" />
                  Demo Mode
                  <span className="text-xs font-normal text-muted-foreground">
                    ({invocations.length} invocations)
                  </span>
                </CardTitle>
                <Button variant="ghost" size="icon" className="size-7" onClick={onToggle}>
                  <ChevronDown className="size-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-0 max-h-[60vh] overflow-y-auto">
              {invocations.length === 0 ? (
                <p className="p-4 text-xs text-muted-foreground italic">
                  No tool invocations yet. Start an analysis to see tools in action.
                </p>
              ) : (
                <div className="divide-y divide-border/30">
                  {invocations.map((inv, i) => (
                    <InvocationItem key={i} invocation={inv} step={i + 1} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}

function InvocationItem({ invocation: inv, step }: { invocation: ToolInvocationEvent; step: number }) {
  const [open, setOpen] = useState(false);

  return (
    <div className={cn(
      "border-l-2",
      inv.status === "completed" ? "border-l-emerald-500" : "border-l-red-500",
    )}>
      <button
        onClick={() => setOpen(!open)}
        className="w-full text-left p-3 hover:bg-muted/30 transition-colors"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[10px] text-muted-foreground w-5 text-right tabular-nums shrink-0">
              {step}
            </span>
            {inv.status === "completed" ? (
              <Check className="size-3.5 shrink-0 text-emerald-400" />
            ) : (
              <X className="size-3.5 shrink-0 text-red-400" />
            )}
            <span className="text-xs font-semibold truncate">{inv.label}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="flex items-center gap-1 text-[10px] text-muted-foreground">
              <Clock className="size-3" />
              {formatDuration(inv.durationMs)}
            </span>
            {open ? (
              <ChevronUp className="size-3.5 text-muted-foreground" />
            ) : (
              <ChevronDown className="size-3.5 text-muted-foreground" />
            )}
          </div>
        </div>
      </button>

      {open && (
        <div className="px-4 pb-3 space-y-3 animate-fade-in">
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
              <Braces className="size-3" /> Input
            </span>
            <TruncatedJson data={inv.input} />
          </div>
          <div>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1 mb-1">
              <BracesOut className="size-3" /> Output
            </span>
            <TruncatedJson data={inv.output} />
          </div>
        </div>
      )}
    </div>
  );
}
