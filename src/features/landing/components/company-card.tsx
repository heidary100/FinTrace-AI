"use client";

import { TrendingUp, ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Company } from "@/types";

interface CompanyCardProps {
  company: Company;
  onSelect: (ticker: string) => void;
  disabled: boolean;
  isSelected: boolean;
}

export function CompanyCard({ company, onSelect, disabled, isSelected }: CompanyCardProps) {
  return (
    <button
      onClick={() => onSelect(company.ticker)}
      disabled={disabled}
      className={cn(
        "group relative flex flex-col text-left rounded-2xl border bg-card/40 p-5 backdrop-blur-sm",
        "transition-all duration-300 hover:bg-card/60 hover:border-border hover:shadow-lg hover:-translate-y-0.5",
        "disabled:opacity-50 disabled:pointer-events-none",
        isSelected
          ? "border-primary/40 ring-1 ring-primary/20 bg-primary/5"
          : "border-border/40",
      )}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/15 transition-all group-hover:bg-primary/15 group-hover:ring-primary/25">
          <TrendingUp className="size-5 text-primary" />
        </div>
        <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
          {company.ticker}
        </span>
      </div>

      {/* Company name */}
      <h3 className="font-serif text-lg font-semibold mb-1">{company.name}</h3>

      {/* Sector */}
      <p className="text-xs text-muted-foreground mb-3 font-medium">{company.sector}</p>

      {/* Description */}
      <p className="text-sm text-muted-foreground/80 leading-relaxed line-clamp-2 mb-4">
        {company.description}
      </p>

      {/* Footer */}
      <div className="mt-auto flex items-center gap-1.5 text-xs text-primary/70 transition-all group-hover:text-primary">
        <span>Run Analysis</span>
        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}
