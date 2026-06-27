"use client";

import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Company, CompanyTier } from "@/types";
import { CompanyIcon } from "./company-icons";

export const TIER_STYLES: Record<CompanyTier, { accent: string; glow: string; ring: string; badge: string }> = {
  tech: {
    accent: "text-sky-400",
    glow: "group-hover:shadow-sky-500/10",
    ring: "ring-sky-500/20",
    badge: "bg-sky-500/10 text-sky-400",
  },
  financial: {
    accent: "text-emerald-400",
    glow: "group-hover:shadow-emerald-500/10",
    ring: "ring-emerald-500/20",
    badge: "bg-emerald-500/10 text-emerald-400",
  },
  diversified: {
    accent: "text-amber-400",
    glow: "group-hover:shadow-amber-500/10",
    ring: "ring-amber-500/20",
    badge: "bg-amber-500/10 text-amber-400",
  },
};

interface CompanyCardProps {
  company: Company;
  onSelect: (ticker: string) => void;
  disabled?: boolean;
  isSelected?: boolean;
}

export function CompanyCard({ company, onSelect, disabled = false, isSelected = false }: CompanyCardProps) {
  const tier = TIER_STYLES[company.tier];

  return (
    <button
      onClick={() => onSelect(company.ticker)}
      disabled={disabled}
      className={cn(
        "glass-card group relative flex flex-col text-left p-5",
        "transition-transform transition-shadow transition-colors duration-300 ease-out",
        "hover:shadow-xl hover:-translate-y-1",
        "active:scale-[0.99] active:translate-y-0",
        "disabled:opacity-50 disabled:pointer-events-none disabled:hover:scale-100 disabled:hover:translate-y-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/30",
        tier.glow,
        isSelected
          ? cn("border-primary/40 ring-1 bg-primary/5", tier.ring)
          : "",
      )}
    >
      {/* Header row */}
      <div className="flex items-center justify-between mb-4">
        <div className={cn(
          "flex size-10 items-center justify-center rounded-xl ring-1 transition-all",
          "bg-primary/5 group-hover:bg-primary/10",
          tier.ring,
          "group-hover:ring-primary/30",
        )}>
          <CompanyIcon name={company.icon} className={cn("size-5 transition-colors", tier.accent)} />
        </div>
        <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums rounded-md bg-muted/50 px-2 py-0.5">
          {company.ticker}
        </span>
      </div>

      {/* Company name */}
      <h3 className="text-subheading mb-1">{company.name}</h3>

      {/* Sector */}
      <p className="text-xs text-muted-foreground mb-3 font-medium">{company.sector}</p>

      {/* Description */}
      <p className="text-body text-muted-foreground/80 line-clamp-2 mb-3">
        {company.description}
      </p>

      {/* Market note (optional) */}
      {company.marketNote && (
        <p className={cn("text-xs mb-3 leading-relaxed line-clamp-1", tier.accent, "opacity-80")}>
          {company.marketNote}
        </p>
      )}

      {/* Footer */}
      <div className="mt-auto flex items-center gap-1.5 text-xs text-primary/70 transition-all group-hover:text-primary">
        <span>Run Analysis</span>
        <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
      </div>
    </button>
  );
}
