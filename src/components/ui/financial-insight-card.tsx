"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, TrendingUp, TrendingDown, Minus, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { EvidenceDrawer } from "@/components/ui/evidence-drawer";
import type { Evidence } from "@/agents/framework";

type TrendDirection = "up" | "down" | "flat";

interface FinancialInsightCardProps {
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  conclusion: string;
  evidence: Evidence[];
  loading?: boolean;
  metric?: { label: string; value: string };
  trend?: TrendDirection;
  confidence?: number;
  cik?: string;
  ticker?: string;
  defaultOpen?: boolean;
}

const trendConfig: Record<TrendDirection, { icon: React.ComponentType<{ className?: string }>; classes: string }> = {
  up: { icon: TrendingUp, classes: "text-emerald-400/70" },
  down: { icon: TrendingDown, classes: "text-red-400/70" },
  flat: { icon: Minus, classes: "text-muted-foreground/50" },
};

function SkeletonCard() {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden animate-pulse">
      <div className="p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="size-4 rounded bg-white/[0.06]" />
          <div className="h-3 rounded bg-white/[0.06] w-32" />
        </div>
        <div className="space-y-2">
          <div className="h-2 rounded bg-white/[0.06]" style={{ width: "90%" }} />
          <div className="h-2 rounded bg-white/[0.06]" style={{ width: "75%" }} />
          <div className="h-2 rounded bg-white/[0.06]" style={{ width: "60%" }} />
        </div>
      </div>
    </div>
  );
}

export function FinancialInsightCard({
  title,
  icon: Icon,
  conclusion,
  evidence,
  loading = false,
  metric,
  trend,
  confidence,
  cik,
  ticker,
  defaultOpen = false,
}: FinancialInsightCardProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const hasEvidence = evidence.length > 0;
  const TrendIcon = trend ? trendConfig[trend].icon : null;
  const trendClasses = trend ? trendConfig[trend].classes : "";

  if (loading) return <SkeletonCard />;

  return (
    <>
      <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden transition-[border-color,background-color] duration-200 hover:border-white/[0.10]">
        {/* Header — clickable expand */}
        <button
          onClick={() => setExpanded(!expanded)}
          className="w-full flex items-center justify-between gap-3 px-3.5 py-3 text-left hover:bg-white/[0.02] transition-colors"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            {Icon && <Icon className="size-4 shrink-0 text-muted-foreground/50" />}
            <span className="text-sm font-medium text-foreground/80">{title}</span>
            {confidence != null && (
              <Badge
                variant={confidence >= 0.7 ? "success" : confidence >= 0.4 ? "warning" : "default"}
                className="text-[9px] px-1.5 py-0"
              >
                {Math.round(confidence * 100)}%
              </Badge>
            )}
          </div>
          {expanded ? (
            <ChevronDown className="size-3.5 shrink-0 text-muted-foreground/40" />
          ) : (
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/40" />
          )}
        </button>

        {/* Body */}
        {expanded && (
          <div className="px-3.5 pb-3 space-y-3 animate-fade-in">
            {/* Conclusion */}
            {conclusion ? (
              <p className="text-sm leading-relaxed text-foreground/70">{conclusion}</p>
            ) : (
              <p className="text-sm text-muted-foreground/40 italic">No data available for this section.</p>
            )}

            {/* Footer */}
            <div className="flex items-center justify-between gap-3 pt-1">
              {/* Key metric + trend */}
              <div className="flex items-center gap-2.5 min-w-0">
                {metric && (
                  <div className="flex items-center gap-1.5">
                    <span className="text-[10px] text-muted-foreground/50 uppercase tracking-wider font-medium">
                      {metric.label}
                    </span>
                    <span className="text-xs font-mono font-semibold text-foreground/80">{metric.value}</span>
                  </div>
                )}
                {TrendIcon && <TrendIcon className={cn("size-3.5 shrink-0", trendClasses)} />}
              </div>

              {/* Evidence button */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setDrawerOpen(true);
                }}
                disabled={!hasEvidence}
                className={cn(
                  "inline-flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-medium transition-colors shrink-0",
                  hasEvidence
                    ? "text-blue-400/70 hover:text-blue-400 hover:bg-blue-500/10"
                    : "text-muted-foreground/30 cursor-not-allowed",
                )}
              >
                <FileText className="size-3" />
                <span>Evidence ({evidence.length})</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Evidence Drawer */}
      <EvidenceDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        evidence={evidence}
        cik={cik}
        ticker={ticker}
      />
    </>
  );
}
