"use client";

import { cn } from "@/lib/utils";
import { TrendingUp, Droplets, TrendingDown, Scale, DollarSign, HelpCircle } from "lucide-react";
import type { AgentReport } from "@/agents/framework";

interface HealthDimension {
  key: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  rating: "Strong" | "Moderate" | "Weak" | "Not Evaluated";
  explanation: string;
  evaluated: boolean;
}

type Rating = HealthDimension["rating"];

const ratingConfig: Record<Rating, { border: string; bg: string; dot: string; label: string }> = {
  Strong: {
    border: "border-emerald-500/20",
    bg: "bg-emerald-500/8",
    dot: "bg-emerald-400",
    label: "text-emerald-400/90",
  },
  Moderate: {
    border: "border-amber-500/20",
    bg: "bg-amber-500/8",
    dot: "bg-amber-400",
    label: "text-amber-400/90",
  },
  Weak: {
    border: "border-red-500/20",
    bg: "bg-red-500/8",
    dot: "bg-red-400",
    label: "text-red-400/90",
  },
  "Not Evaluated": {
    border: "border-white/[0.04]",
    bg: "bg-white/[0.02]",
    dot: "bg-muted-foreground/20",
    label: "text-muted-foreground/40",
  },
};

function parsePct(value: string): number | null {
  const m = value.match(/^([\d.]+)%/);
  return m ? parseFloat(m[1]) : null;
}

function evaluateProfitability(report: AgentReport): HealthDimension {
  const margin = report.keyRatios?.netProfitMargin;
  if (margin) {
    const pct = parsePct(margin.value);
    if (pct != null) {
      if (pct > 10) return { key: "profitability", label: "Profitability", icon: TrendingUp, rating: "Strong", explanation: `Net profit margin of ${margin.value} demonstrates strong earnings relative to revenue.`, evaluated: true };
      if (pct > 5) return { key: "profitability", label: "Profitability", icon: TrendingUp, rating: "Moderate", explanation: `Net profit margin of ${margin.value} is adequate but below top-quartile benchmarks.`, evaluated: true };
      return { key: "profitability", label: "Profitability", icon: TrendingUp, rating: "Weak", explanation: `Net profit margin of ${margin.value} is thin, indicating limited pricing power or high cost structure.`, evaluated: true };
    }
  }
  const roe = report.keyRatios?.returnOnEquity;
  if (roe) {
    const pct = parsePct(roe.value);
    if (pct != null && pct > 10) return { key: "profitability", label: "Profitability", icon: TrendingUp, rating: "Strong", explanation: `Return on equity of ${roe.value} indicates strong capital efficiency.`, evaluated: true };
  }
  return { key: "profitability", label: "Profitability", icon: TrendingUp, rating: "Not Evaluated", explanation: "Net profit margin and return metrics were unavailable from SEC XBRL data.", evaluated: false };
}

function evaluateLiquidity(report: AgentReport): HealthDimension {
  const ocf = report.keyRatios?.operatingCashFlowRatio;
  if (ocf) {
    const val = parsePct(ocf.value);
    if (val != null) {
      if (val > 0.5) return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Strong", explanation: `Operating cash flow ratio of ${ocf.value} shows robust ability to cover liabilities.`, evaluated: true };
      if (val > 0.2) return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Moderate", explanation: `Operating cash flow ratio of ${ocf.value} is within acceptable range.`, evaluated: true };
      return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Weak", explanation: `Operating cash flow ratio of ${ocf.value} suggests potential liquidity constraints.`, evaluated: true };
    }
  }
  // Fallback: check conclusion text
  const liq = report.liquidity.conclusion.toLowerCase();
  if (liq.includes("strong") || liq.includes("adequate")) return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Moderate", explanation: "Liquidity appears adequate based on available data.", evaluated: true };
  if (liq.includes("weak") || liq.includes("concern")) return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Weak", explanation: "Liquidity concerns were noted in the analysis.", evaluated: true };
  return { key: "liquidity", label: "Liquidity", icon: Droplets, rating: "Not Evaluated", explanation: "Operating cash flow ratio could not be calculated from available SEC data.", evaluated: false };
}

function evaluateGrowth(report: AgentReport): HealthDimension {
  const rev = report.revenueAnalysis.conclusion.toLowerCase();
  const growth = report.growth.conclusion.toLowerCase();
  const combined = `${rev} ${growth}`;

  if (combined.includes("grow") || combined.includes("increas") || combined.includes("expand") || combined.includes("cagr")) {
    return { key: "growth", label: "Growth", icon: TrendingDown, rating: "Strong", explanation: "Revenue is growing, indicating expanding market share or pricing power.", evaluated: true };
  }
  if (combined.includes("declin") || combined.includes("decreas") || combined.includes("contracted") || combined.includes("shrunk")) {
    return { key: "growth", label: "Growth", icon: TrendingDown, rating: "Weak", explanation: "Revenue is declining, suggesting competitive or macroeconomic headwinds.", evaluated: true };
  }
  if (combined.includes("stable") || combined.includes("flat") || combined.includes("moderate")) {
    return { key: "growth", label: "Growth", icon: TrendingDown, rating: "Moderate", explanation: "Revenue is stable with moderate growth trajectory.", evaluated: true };
  }
  if (combined.length > 10) {
    return { key: "growth", label: "Growth", icon: TrendingDown, rating: "Moderate", explanation: "Growth trajectory appears stable based on available data.", evaluated: true };
  }
  return { key: "growth", label: "Growth", icon: TrendingDown, rating: "Not Evaluated", explanation: "Insufficient revenue trend data to assess growth trajectory.", evaluated: false };
}

function evaluateLeverage(report: AgentReport): HealthDimension {
  const dte = report.keyRatios?.debtToEquity;
  if (dte) {
    const pct = parsePct(dte.value);
    if (pct != null) {
      if (pct < 100) return { key: "leverage", label: "Leverage", icon: Scale, rating: "Strong", explanation: `Debt-to-equity of ${dte.value} indicates conservative leverage with low financial risk.`, evaluated: true };
      if (pct < 200) return { key: "leverage", label: "Leverage", icon: Scale, rating: "Moderate", explanation: `Debt-to-equity of ${dte.value} is within a manageable range.`, evaluated: true };
      return { key: "leverage", label: "Leverage", icon: Scale, rating: "Weak", explanation: `Debt-to-equity of ${dte.value} signals elevated leverage that warrants monitoring.`, evaluated: true };
    }
  }
  // Fallback: check debt analysis conclusion
  const debt = report.debtAnalysis.conclusion.toLowerCase();
  if (debt.includes("conservative") || debt.includes("low") || debt.includes("manageable")) {
    return { key: "leverage", label: "Leverage", icon: Scale, rating: "Moderate", explanation: "Leverage appears manageable based on the debt analysis.", evaluated: true };
  }
  if (debt.includes("high") || debt.includes("elevated") || debt.includes("concern")) {
    return { key: "leverage", label: "Leverage", icon: Scale, rating: "Weak", explanation: "Elevated leverage levels were identified in the debt analysis.", evaluated: true };
  }
  return { key: "leverage", label: "Leverage", icon: Scale, rating: "Not Evaluated", explanation: "Debt-to-equity ratio could not be computed from available SEC data (liabilities or equity data missing).", evaluated: false };
}

function evaluateCashFlow(report: AgentReport): HealthDimension {
  const ocf = report.keyRatios?.operatingCashFlowRatio;
  if (ocf) {
    const val = parsePct(ocf.value);
    if (val != null && val > 0) {
      return { key: "cashflow", label: "Cash Flow", icon: DollarSign, rating: "Strong", explanation: `Positive operating cash flow ratio of ${ocf.value} indicates healthy internal cash generation.`, evaluated: true };
    }
    if (val != null && val <= 0) {
      return { key: "cashflow", label: "Cash Flow", icon: DollarSign, rating: "Weak", explanation: `Operating cash flow ratio of ${ocf.value} indicates negative cash generation relative to liabilities.`, evaluated: true };
    }
  }
  // Fallback: check liquidity conclusion for cash flow signals
  const liq = report.liquidity.conclusion.toLowerCase();
  if (liq.includes("negative") || liq.includes("deteriorat")) {
    return { key: "cashflow", label: "Cash Flow", icon: DollarSign, rating: "Weak", explanation: "Cash flow deterioration was noted in the liquidity assessment.", evaluated: true };
  }
  if (liq.includes("positive") || liq.includes("strong") || liq.includes("healthy")) {
    return { key: "cashflow", label: "Cash Flow", icon: DollarSign, rating: "Strong", explanation: "Cash generation appears healthy based on the liquidity analysis.", evaluated: true };
  }
  return { key: "cashflow", label: "Cash Flow", icon: DollarSign, rating: "Not Evaluated", explanation: "Operating cash flow data was insufficient to evaluate cash generation adequacy.", evaluated: false };
}

function evaluateAll(report: AgentReport): HealthDimension[] {
  return [
    evaluateProfitability(report),
    evaluateLiquidity(report),
    evaluateGrowth(report),
    evaluateLeverage(report),
    evaluateCashFlow(report),
  ];
}

interface FinancialHealthSummaryProps {
  report: AgentReport;
}

export function FinancialHealthSummary({ report }: FinancialHealthSummaryProps) {
  const dimensions = evaluateAll(report);
  const evaluated = dimensions.filter((d) => d.evaluated).length;
  const notEvaluated = dimensions.filter((d) => !d.evaluated).length;

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 px-1">
        <Scale className="size-3 text-muted-foreground/40" />
        <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
          Financial Health Summary
        </span>
        <span className="text-[10px] text-muted-foreground/30 ml-auto">
          {evaluated} evaluated
          {notEvaluated > 0 && ` · ${notEvaluated} incomplete`}
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {dimensions.map((d) => {
          const cfg = ratingConfig[d.rating];
          return (
            <div
              key={d.key}
              className={cn(
                "rounded-lg border px-3 py-2.5 space-y-2 transition-colors",
                cfg.border,
                cfg.bg,
              )}
            >
              {/* Header: icon + rating */}
              <div className="flex items-start justify-between gap-2">
                <d.icon className="size-3.5 text-muted-foreground/40 shrink-0" />
                <span className={cn("text-[10px] font-semibold whitespace-nowrap", cfg.label)}>
                  {d.rating}
                </span>
              </div>

              {/* Label */}
              <span className="text-[11px] font-medium text-foreground/70 block">{d.label}</span>

              {/* Visual indicator bar */}
              <div className="h-1 rounded-full bg-white/[0.06] overflow-hidden">
                <div
                  className={cn(
                    "h-full rounded-full transition-[width,background-color] duration-700 ease-out",
                    d.rating === "Strong" && "bg-emerald-400 w-[85%]",
                    d.rating === "Moderate" && "bg-amber-400 w-[55%]",
                    d.rating === "Weak" && "bg-red-400 w-[25%]",
                    d.rating === "Not Evaluated" && "bg-muted-foreground/20 w-[10%]",
                  )}
                />
              </div>

              {/* Explanation */}
              <p className="text-[10px] text-muted-foreground/50 leading-relaxed">
                {d.explanation}
              </p>

              {/* Incomplete indicator */}
              {!d.evaluated && (
                <div className="flex items-center gap-1 text-[10px] text-muted-foreground/30">
                  <HelpCircle className="size-3" />
                  Insufficient data
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
