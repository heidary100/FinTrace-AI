"use client";

import { useState } from "react";
import { ChevronDown, ChevronRight, Check, Loader2, Circle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ActivityStep } from "@/types/agent-activity";

interface MethodologyStep {
  id: number;
  label: string;
  description: string;
}

const PIPELINE: MethodologyStep[] = [
  {
    id: 1,
    label: "Company Identification",
    description: "Resolve ticker symbol to SEC Central Index Key (CIK) via the official SEC company_tickers.json mapping file.",
  },
  {
    id: 2,
    label: "SEC Filing Retrieval",
    description: "Fetch structured company facts JSON from the SEC EDGAR XBRL API at data.sec.gov/api/xbrl/companyfacts. All requests include a User-Agent header per SEC requirements.",
  },
  {
    id: 3,
    label: "XBRL Extraction",
    description: "Parse the us-gaap taxonomy tree to locate financial concepts using multiple equivalent GAAP tags per metric (e.g. Revenue: Revenues, SalesRevenueNet, TotalRevenues).",
  },
  {
    id: 4,
    label: "Financial Normalization",
    description: "Filter annual filings (FY), sort by fiscal year, deduplicate, and compute derived values such as Equity = Assets − Liabilities when direct equity data is unavailable.",
  },
  {
    id: 5,
    label: "Ratio Computation",
    description: "Calculate key financial ratios from normalized arrays: Net Profit Margin, Return on Assets, Return on Equity, Debt-to-Equity, Asset Turnover, and Operating Cash Flow Ratio.",
  },
  {
    id: 6,
    label: "Trend Analysis",
    description: "Compute year-over-year growth rates, compound annual growth rates (CAGR), and detect anomalies including revenue decline, margin compression, rising leverage, and negative operating cash flow.",
  },
  {
    id: 7,
    label: "Evidence Generation",
    description: "Build structured evidence objects linking each computed metric back to its SEC source, including XBRL concept name, fiscal period, raw value, and calculation methodology.",
  },
  {
    id: 8,
    label: "Executive Report Synthesis",
    description: "Synthesize all metrics, trends, risk signals, and evidence into a structured investment report via LLM reasoning, with every conclusion traceable to its SEC citation.",
  },
];

interface MethodologyPanelProps {
  steps: ActivityStep[];
  loading: boolean;
}

function getCurrentMethodologyStep(steps: ActivityStep[]): number {
  const runningStep = steps.find((s) => s.status === "in-progress");
  if (!runningStep) {
    const allCompleted = steps.length > 0 && steps.every((s) => s.status === "completed");
    if (allCompleted) return 8; // all done
    if (steps.length === 0) return 0; // not started
    return 1; // company identification done, waiting
  }

  switch (runningStep.id) {
    case "fetch-data":
      return 2;
    case "compute-ratios":
      return 5;
    case "analyze-trends":
      return 6;
    case "generate-report":
      return 7;
    default:
      return 1;
  }
}

function getStepStatus(
  stepId: number,
  currentStep: number,
  allCompleted: boolean,
): "completed" | "active" | "pending" {
  if (allCompleted) return "completed";
  if (stepId < currentStep) return "completed";
  if (stepId === currentStep) return "active";
  return "pending";
}

export function MethodologyPanel({ steps, loading }: MethodologyPanelProps) {
  const [expanded, setExpanded] = useState(false);
  const currentStep = getCurrentMethodologyStep(steps);
  const allCompleted = steps.length > 0 && steps.every((s) => s.status === "completed");

  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      {/* Toggle header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            Methodology
          </span>
          {allCompleted && (
            <span className="text-[9px] text-emerald-400/60 font-medium">Verified</span>
          )}
          {loading && currentStep > 0 && (
            <span className="text-[9px] text-blue-400/60 font-medium">Step {currentStep}/8</span>
          )}
        </div>
        {expanded ? (
          <ChevronDown className="size-3.5 text-muted-foreground/40" />
        ) : (
          <ChevronRight className="size-3.5 text-muted-foreground/40" />
        )}
      </button>

      {/* Body */}
      {expanded && (
        <div className="px-3 pb-3 animate-fade-in">
          <div className="relative">
            {/* Vertical line */}
            <div className="absolute left-[11px] top-1 bottom-1 w-px bg-white/[0.06]" />

            <div className="space-y-0">
              {PIPELINE.map((step) => {
                const status = getStepStatus(step.id, currentStep, allCompleted);
                const isActive = status === "active";

                return (
                  <div key={step.id} className="relative flex items-start gap-3 py-1.5">
                    {/* Icon */}
                    <div
                      className={cn(
                        "relative z-10 flex size-[22px] shrink-0 items-center justify-center rounded-full border",
                        status === "completed" && "border-emerald-500/40 bg-emerald-500/10",
                        status === "active" && "border-blue-500/40 bg-blue-500/10 ring-2 ring-blue-500/20",
                        status === "pending" && "border-white/[0.04] bg-transparent",
                      )}
                    >
                      {status === "completed" ? (
                        <Check className="size-3 text-emerald-400" />
                      ) : isActive ? (
                        <Loader2 className="size-3 text-blue-400 animate-spin" />
                      ) : (
                        <Circle className="size-2 text-muted-foreground/20" />
                      )}
                    </div>

                    {/* Content */}
                    <div className="min-w-0 flex-1 pt-0.5">
                      <div className="flex items-center gap-2">
                        <span
                          className={cn(
                            "text-xs font-medium",
                            status === "completed" && "text-emerald-400/80",
                            isActive && "text-blue-300",
                            status === "pending" && "text-muted-foreground/40",
                          )}
                        >
                          {step.label}
                        </span>
                        <span className={cn(
                          "text-[9px] font-mono text-muted-foreground/30",
                          isActive && "text-blue-400/50",
                        )}>
                          0{step.id}
                        </span>
                      </div>
                      {isActive && (
                        <p className="text-[10px] text-muted-foreground/50 mt-0.5 leading-relaxed animate-fade-in">
                          {step.description}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Footer note */}
          <div className="mt-3 pt-2 border-t border-white/[0.04]">
            <p className="text-[10px] text-muted-foreground/30 leading-relaxed">
              This pipeline is fully deterministic and reproducible. Every step operates on publicly available SEC EDGAR data. No proprietary data sources or black-box models are used for data extraction.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
