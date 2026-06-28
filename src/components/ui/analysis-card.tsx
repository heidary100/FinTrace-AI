"use client";

import { useState } from "react";
import {
  ChevronDown, ChevronRight, Check, X, ExternalLink, Copy, BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Evidence } from "@/agents/framework";

type CardStatus = "loading" | "available" | "partial" | "unavailable";

interface AnalysisCardProps {
  title: string;
  icon: React.ComponentType<{ className?: string }>;
  status: CardStatus;
  summary?: string;
  metrics?: { label: string; value: string }[];
  evidence?: Evidence[];
  whyMatters?: string;
  confidence?: number;
  trend?: "up" | "down" | "flat";
  cik?: string;
  ticker?: string;
  defaultOpen?: boolean;
}

function padCik(cik: string): string {
  return cik.replace(/^0*/, "").padStart(10, "0");
}

function buildSecUrl(cik: string, accession?: string): string {
  const padded = padCik(cik);
  if (accession) {
    const noDash = accession.replace(/-/g, "");
    return `https://www.sec.gov/Archives/edgar/data/${padded}/${noDash}/${noDash}-index.html`;
  }
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${padded}&type=10-K`;
}

export function AnalysisCard({
  title, icon: Icon, status, summary, metrics, evidence, whyMatters,
  confidence, trend, cik, ticker, defaultOpen = false,
}: AnalysisCardProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [evidenceExpanded, setEvidenceExpanded] = useState(false);
  const isLoading = status === "loading";
  const isAvailable = status === "available";
  const isUnavailable = status === "unavailable";

  // Skeleton state
  if (isLoading) {
    return (
      <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
          <div className="h-3 w-28 rounded animate-skeleton bg-white/[0.06]" />
        </div>
        <div className="space-y-2 pl-6">
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "90%" }} />
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "65%" }} />
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "75%" }} />
        </div>
      </div>
    );
  }

  // Unavailable state
  if (isUnavailable) {
    return (
      <div className="rounded-xl border border-amber-500/10 bg-amber-500/[0.02] p-4">
        <div className="flex items-center gap-2 mb-2">
          <Icon className="size-4 text-amber-400/40" />
          <span className="text-sm font-medium text-amber-400/60">{title}</span>
          <Badge variant="outline" className="text-[8px] px-1.5 py-0 text-muted-foreground/30 ml-auto">Data Unavailable</Badge>
        </div>
        <p className="text-[12px] text-muted-foreground/40 leading-relaxed pl-6">
          No SEC XBRL data was found for this section. The underlying GAAP concepts may not be reported by this company.
        </p>
      </div>
    );
  }

  return (
    <div className={cn(
      "rounded-xl border transition-[border-color,background-color] duration-200",
      isAvailable ? "border-white/[0.06] bg-white/[0.02]" : "border-white/[0.04] bg-white/[0.01]",
    )}>
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className="size-4 text-muted-foreground/50 shrink-0" />
          <span className="text-sm font-semibold text-foreground/80">{title}</span>
          {confidence != null && (
            <Badge variant={confidence >= 0.7 ? "success" : confidence >= 0.4 ? "warning" : "outline"} className="text-[8px] px-1.5 py-0">
              {Math.round(confidence * 100)}%
            </Badge>
          )}
          {trend && (
            <span className={cn(
              "text-[10px] font-medium",
              trend === "up" && "text-emerald-400/60",
              trend === "down" && "text-red-400/60",
              trend === "flat" && "text-muted-foreground/40",
            )}>
              {trend === "up" ? "↑" : trend === "down" ? "↓" : "→"} {trend === "up" ? "Positive" : trend === "down" ? "Declining" : "Stable"}
            </span>
          )}
        </div>
        {expanded ? <ChevronDown className="size-3.5 text-muted-foreground/30 shrink-0" /> : <ChevronRight className="size-3.5 text-muted-foreground/30 shrink-0" />}
      </button>

      {/* Body */}
      {expanded && (
        <div className="px-4 pb-4 space-y-3 animate-fade-in border-t border-white/[0.04] pt-3">
          {/* Summary */}
          {summary ? (
            <p className="text-[13px] text-foreground/70 leading-relaxed">{summary}</p>
          ) : (
            <p className="text-[12px] text-muted-foreground/40 italic">No detailed analysis available for this section.</p>
          )}

          {/* Key Metrics */}
          {metrics && metrics.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {metrics.map((m) => (
                <div key={m.label} className="rounded-lg bg-white/[0.03] px-2.5 py-1.5">
                  <span className="text-[9px] text-muted-foreground/40 uppercase tracking-wider block">{m.label}</span>
                  <span className="text-[12px] font-semibold text-foreground/80 font-mono">{m.value}</span>
                </div>
              ))}
            </div>
          )}

          {/* Why This Matters */}
          {whyMatters && (
            <div className="rounded-lg bg-white/[0.02] px-3 py-2">
              <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40 block mb-1">Why This Matters</span>
              <p className="text-[11px] text-muted-foreground/60 leading-relaxed">{whyMatters}</p>
            </div>
          )}

          {/* Evidence */}
          {evidence && evidence.length > 0 && (
            <div className="space-y-2">
              <button
                onClick={() => setEvidenceExpanded(!evidenceExpanded)}
                className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40 hover:text-foreground/60 transition-colors"
              >
                <BookOpen className="size-3" />
                <span>SEC Evidence ({evidence.length})</span>
                {evidenceExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
              </button>

              {evidenceExpanded && (
                <div className="space-y-1.5 animate-fade-in">
                  {evidence.map((ev, i) => (
                    <div key={i} className="rounded-lg border border-white/[0.04] bg-white/[0.02] px-3 py-2">
                      <div className="flex items-center gap-2 mb-1.5">
                        {ev.filingType && <Badge variant="outline" className="text-[8px] px-1.5 py-0 uppercase">{ev.filingType}</Badge>}
                        {ev.filingDate && <span className="text-[10px] text-muted-foreground/40">{ev.filingDate}</span>}
                        {ev.concept && <span className="text-[10px] font-mono text-muted-foreground/50 ml-auto">{ev.concept}</span>}
                      </div>
                      {ev.value && <p className="text-[11px] font-mono text-foreground/70 mb-1">Value: {ev.value}</p>}
                      {ev.calculation && ev.calculation !== "N/A" && (
                        <p className="text-[10px] font-mono text-muted-foreground/50">Calculation: {ev.calculation}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1.5">
                        {cik && (
                          <a href={buildSecUrl(cik, ev.accessionNumber)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] text-blue-400/60 hover:text-blue-400 transition-colors">
                            <ExternalLink className="size-2.5" /> View Filing
                          </a>
                        )}
                        <button
                          onClick={() => navigator.clipboard.writeText(`${ev.filingType ?? ""} ${ev.filingDate ?? ""} ${ev.concept ?? ""} ${ev.value ?? ""}`)}
                          className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/40 hover:text-foreground/60 transition-colors"
                        >
                          <Copy className="size-2.5" /> Copy Citation
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
