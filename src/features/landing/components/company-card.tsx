"use client";

import { ArrowRight, FileText } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Company, CompanyTier } from "@/types";
import { CompanyIcon } from "./company-icons";
import { Badge } from "@/components/ui/badge";

export const TIER_STYLES: Record<CompanyTier, { accent: string; glow: string; ring: string }> = {
  tech: {
    accent: "text-sky-400",
    glow: "group-hover:shadow-sky-500/10",
    ring: "ring-sky-500/20",
  },
  financial: {
    accent: "text-emerald-400",
    glow: "group-hover:shadow-emerald-500/10",
    ring: "ring-emerald-500/20",
  },
  diversified: {
    accent: "text-amber-400",
    glow: "group-hover:shadow-amber-500/10",
    ring: "ring-amber-500/20",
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
        "group relative flex flex-col text-left rounded-xl border border-border/40 bg-card/30 backdrop-blur-sm",
        "transition-[transform,border-color,background-color] duration-300 ease-out",
        "hover:-translate-y-1 hover:border-border/60 hover:bg-card/40",
        "active:scale-[0.98] active:translate-y-0",
        "disabled:opacity-50 disabled:pointer-events-none disabled:hover:scale-100 disabled:hover:translate-y-0",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/30",
        tier.glow,
        isSelected
          ? cn("border-primary/40 ring-2 ring-primary/20 bg-primary/5")
          : "hover:border-border/70 hover:bg-card/50",
      )}
    >
      {/* Top accent line */}
      <div className={cn(
        "absolute top-0 left-4 right-4 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300",
        tier.accent.replace("text-", "bg-").replace("-400", "-400/30"),
      )} />

      {/* Body */}
      <div className="flex flex-col flex-1 p-4">
        {/* Header row: icon + ticker + filing badge */}
        <div className="flex items-center justify-between mb-3">
          <div className={cn(
            "flex size-10 items-center justify-center rounded-xl ring-1 transition-[ring,background-color] duration-300",
            "bg-card/40",
            tier.ring,
            "group-hover:ring-2 group-hover:bg-card/60",
          )}>
            <CompanyIcon name={company.icon} className={cn("size-5 transition-colors duration-300", tier.accent)} />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-mono uppercase tracking-wider">
              {company.ticker}
            </Badge>
            <Badge variant="outline" className="text-[8px] px-1.5 py-0 font-mono text-muted-foreground/40 border-white/[0.04]">
              10-K
            </Badge>
          </div>
        </div>

        {/* Company name */}
        <h3 className="text-sm font-semibold text-foreground/80 mb-1">{company.name}</h3>

        {/* Sector */}
        <p className="text-[11px] text-muted-foreground/50 mb-2 font-medium">{company.sector}</p>

        {/* Description */}
        <p className="text-[12px] text-muted-foreground/60 leading-relaxed line-clamp-2 mb-3">
          {company.description}
        </p>

        {/* Market note (optional) */}
        {company.marketNote && (
          <p className={cn("text-[11px] mb-2 leading-relaxed line-clamp-1", tier.accent, "opacity-70")}>
            {company.marketNote}
          </p>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Footer */}
        <div className="flex items-center justify-between pt-2 border-t border-border/20 gap-2">
          <span className="text-[10px] text-muted-foreground/30 truncate">SEC 10-K · XBRL</span>
          <div className="flex items-center gap-1 text-[11px] text-primary/60 group-hover:text-primary transition-colors duration-300 shrink-0">
            <span>Analyse</span>
            <ArrowRight className="size-3 transition-transform duration-300 group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>
    </button>
  );
}
