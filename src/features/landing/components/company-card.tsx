"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Company } from "@/types";
import { CompanyIcon } from "./company-icons";
import { Badge } from "@/components/ui/badge";

interface CompanyCardProps {
  company: Company;
  onSelect?: (ticker: string) => void;
  disabled?: boolean;
  isSelected?: boolean;
}

export function CompanyCard({ company, onSelect, disabled = false, isSelected = false }: CompanyCardProps) {
  const router = useRouter();

  const handleClick = () => {
    if (onSelect) {
      onSelect(company.ticker);
    } else {
      router.push(`/analyze/${company.ticker}`);
    }
  };

  return (
    <button
      onClick={handleClick}
      disabled={disabled}
      className={cn(
        "group relative flex flex-col text-left rounded-xl border border-white/[0.06] bg-white/[0.02] backdrop-blur-sm",
        "transition-[transform,border-color,background-color] duration-300 ease-out",
        "hover:-translate-y-1 hover:border-white/[0.12] hover:bg-white/[0.04]",
        "active:scale-[0.98] active:translate-y-0",
        "disabled:opacity-40 disabled:pointer-events-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary/30",
        isSelected && "border-primary/40 ring-2 ring-primary/20 bg-primary/5",
      )}
    >
      <div className="flex flex-col flex-1 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex size-9 items-center justify-center rounded-lg bg-white/[0.04] ring-1 ring-white/[0.06] group-hover:ring-white/[0.12] transition-all duration-300">
            <CompanyIcon name={company.icon} className="size-4.5 text-muted-foreground/60" />
          </div>
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 font-mono uppercase">{company.ticker}</Badge>
            <Badge variant="outline" className="text-[8px] px-1.5 py-0 font-mono text-muted-foreground/30 border-white/[0.04]">10-K</Badge>
          </div>
        </div>
        <h3 className="text-sm font-semibold text-foreground/80 mb-1">{company.name}</h3>
        <p className="text-[11px] text-muted-foreground/50 mb-2 font-medium">{company.sector}</p>
        <p className="text-[12px] text-muted-foreground/60 leading-relaxed line-clamp-2 mb-3">{company.description}</p>
        {company.marketNote && <p className="text-[11px] mb-2 leading-relaxed line-clamp-1 text-muted-foreground/40">{company.marketNote}</p>}
        <div className="flex-1" />
        <div className="flex items-center justify-between pt-2 border-t border-white/[0.04] gap-2">
          <span className="text-[10px] text-muted-foreground/30 truncate">SEC 10-K</span>
          <div className="flex items-center gap-1 text-[11px] text-primary/50 group-hover:text-primary/80 transition-colors shrink-0">
            <span>Analyse</span>
            <ArrowRight className="size-3 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>
      </div>
    </button>
  );
}
