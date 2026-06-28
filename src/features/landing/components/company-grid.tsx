"use client";

import { cn } from "@/lib/utils";
import { COMPANIES, COMPANY_TIERS, type Company, type CompanyTier } from "@/types";
import { CompanyCard } from "./company-card";

interface CompanyGridProps {
  companies?: Company[];
  onSelect?: (ticker: string) => void;
  disabled?: boolean;
  selectedTicker?: string | null;
  groupByTier?: boolean;
  className?: string;
  columns?: 3 | 4;
}

export function CompanyGrid({
  companies = COMPANIES,
  onSelect,
  disabled = false,
  selectedTicker = null,
  groupByTier = false,
  className,
  columns = 4,
}: CompanyGridProps) {
  const handleSelect = onSelect ?? (() => {});

  const gridCols = columns === 4
    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
    : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3";

  if (!groupByTier) {
    return (
      <div className={cn("px-4 sm:px-6 max-w-7xl mx-auto pb-8", className)}>
        <div className={cn("grid gap-3 sm:gap-4", gridCols)}>
          {companies.map((company) => (
            <CompanyCard
              key={company.ticker}
              company={company}
              onSelect={handleSelect}
              disabled={disabled}
              isSelected={selectedTicker === company.ticker}
            />
          ))}
        </div>
      </div>
    );
  }

  const tiers: CompanyTier[] = ["tech", "financial", "diversified"];

  return (
    <div className={cn("space-y-8 sm:space-y-12", className)}>
      {tiers.map((tier) => {
        const tierCompanies = companies.filter((c) => c.tier === tier);
        if (tierCompanies.length === 0) return null;
        const meta = COMPANY_TIERS[tier];
        return (
          <div key={tier}>
            <div className="mb-3 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
              <h3 className="text-xs font-semibold text-foreground/60 uppercase tracking-wider">{meta.label}</h3>
              <span className="text-[10px] text-muted-foreground/30 hidden sm:inline">{meta.description}</span>
            </div>
            <div className={cn("grid gap-4", gridCols)}>
              {tierCompanies.map((company) => (
                <CompanyCard key={company.ticker} company={company} onSelect={handleSelect} disabled={disabled} isSelected={selectedTicker === company.ticker} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
