"use client";

import { useState, useRef } from "react";
import {
  ChevronDown, ChevronRight, ExternalLink, Copy, FileText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Evidence } from "@/agents/framework";

type CardStatus = "loading" | "available" | "unavailable";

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

/* ─── Skeleton ────────────────────────── */

function SkeletonCard() {
  return (
    <div className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
        <div className="h-3 w-28 rounded animate-skeleton bg-white/[0.06]" />
      </div>
      <div className="space-y-2 pl-6">
        <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "90%" }} />
        <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "65%" }} />
      </div>
    </div>
  );
}

/* ─── Unavailable ─────────────────────── */

function UnavailableCard({ title, icon: Icon }: { title: string; icon: React.ComponentType<{ className?: string }> }) {
  return (
    <div className="rounded-xl border border-amber-500/10 bg-amber-500/[0.02] p-4">
      <div className="flex items-center gap-2 mb-2">
        <Icon className="size-4 text-amber-400/40" />
        <span className="text-sm font-medium text-amber-400/60">{title}</span>
        <Badge variant="outline" className="text-[8px] px-1.5 py-0 text-muted-foreground/30 ml-auto">Unavailable</Badge>
      </div>
      <p className="text-[12px] text-muted-foreground/40 leading-relaxed pl-6">
        No SEC XBRL data was found for this section.
      </p>
    </div>
  );
}

/* ─── Main card ───────────────────────── */

export function AnalysisCard({
  title, icon: Icon, status, summary, metrics, evidence, whyMatters,
  confidence, trend, cik, ticker, defaultOpen = false,
}: AnalysisCardProps) {
  const [expanded, setExpanded] = useState(defaultOpen);

  if (status === "loading") return <SkeletonCard />;
  if (status === "unavailable") return <UnavailableCard title={title} icon={Icon} />;

  const hasEvidence = (evidence?.length ?? 0) > 0;
  const previewEvidence = hasEvidence ? evidence!.slice(0, 2) : [];
  const remainingCount = hasEvidence ? evidence!.length - 2 : 0;

  return (
    <div className={cn(
      "rounded-xl border transition-all duration-200",
      expanded
        ? "border-white/[0.1] bg-white/[0.02] shadow-[0_0_15px_-5px_rgba(255,255,255,0.03)]"
        : "border-white/[0.06] bg-white/[0.02] hover:border-white/[0.1]",
    )}>
      {/* ── Header ──────────────────────────── */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors duration-150"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <Icon className={cn("size-4 shrink-0 transition-colors", expanded ? "text-muted-foreground/70" : "text-muted-foreground/50")} />
          <span className="text-sm font-semibold text-foreground/80">{title}</span>
          <Badge variant="success" className="text-[8px] px-1.5 py-0">Ready</Badge>
          {confidence != null && (
            <Badge variant={confidence >= 0.7 ? "success" : confidence >= 0.4 ? "warning" : "outline"} className="text-[8px] px-1.5 py-0">
              {Math.round(confidence * 100)}%
            </Badge>
          )}
          {trend && (
            <span className={cn(
              "text-[10px] font-medium hidden sm:inline",
              trend === "up" && "text-emerald-400/60",
              trend === "down" && "text-red-400/60",
              trend === "flat" && "text-muted-foreground/40",
            )}>
              {trend === "up" ? "↑ Positive" : trend === "down" ? "↓ Declining" : "→ Stable"}
            </span>
          )}
        </div>
        <ChevronDown className={cn(
          "size-3.5 text-muted-foreground/30 shrink-0 transition-transform duration-200",
          expanded ? "rotate-0" : "-rotate-90",
        )} />
      </button>

      {/* ── Body ────────────────────────────── */}
      <div
        className={cn(
          "overflow-hidden transition-all duration-300 ease-out",
          expanded ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0",
        )}
      >
        <div className="px-4 pb-4 space-y-3 border-t border-white/[0.04] pt-3">
          {summary ? (
            <p className="text-[13px] text-foreground/70 leading-relaxed">{summary}</p>
          ) : (
            <p className="text-[12px] text-muted-foreground/40 italic">No analysis available for this section.</p>
          )}

          {metrics && metrics.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {metrics.map((m) => (
                <div key={m.label} className="rounded-lg bg-white/[0.03] px-2.5 py-1.5 border border-white/[0.04]">
                  <span className="text-[9px] text-muted-foreground/40 uppercase tracking-wider block">{m.label}</span>
                  <span className="text-[12px] font-semibold text-foreground/80 font-mono">{m.value}</span>
                </div>
              ))}
            </div>
          )}

          {previewEvidence.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center gap-1.5 text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                <FileText className="size-2.5" />
                <span>Evidence Preview</span>
              </div>
              {previewEvidence.map((ev, i) => (
                <div key={i} className="flex items-center gap-2 rounded bg-white/[0.02] px-2.5 py-1.5 text-[11px] min-w-0">
                  {ev.filingType && <Badge variant="outline" className="text-[7px] px-1 py-0 uppercase leading-3 shrink-0">{ev.filingType}</Badge>}
                  {ev.concept && <span className="font-mono text-muted-foreground/50 truncate min-w-0">{ev.concept}</span>}
                  {ev.value && <span className="font-mono text-foreground/70 ml-auto shrink-0 tabular-nums">{ev.value}</span>}
                </div>
              ))}
              {remainingCount > 0 && (
                <p className="text-[10px] text-muted-foreground/30">+{remainingCount} more citation{remainingCount > 1 ? "s" : ""}</p>
              )}
            </div>
          )}

          {/* Footer */}
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/[0.04]">
            {hasEvidence && (
              <span className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/50">
                <FileText className="size-3" />
                <span>{evidence!.length} SEC citation{evidence!.length > 1 ? "s" : ""}</span>
              </span>
            )}
            {cik && hasEvidence && (
              <a
                href={buildSecUrl(cik, evidence![0]?.accessionNumber)}
                target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-blue-400/60 hover:text-blue-400 transition-colors"
              >
                <ExternalLink className="size-3" /> Open Filing
              </a>
            )}
            {hasEvidence && (
              <button
                onClick={() => navigator.clipboard.writeText(
                  evidence!.map((e) => `${e.filingType ?? ""} ${e.filingDate ?? ""} ${e.concept ?? ""} ${e.value ?? ""}`).join("; ")
                )}
                className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/40 hover:text-foreground/60 transition-colors"
              >
                <Copy className="size-3" /> Copy All
              </button>
            )}
            {whyMatters && (
              <span className="text-[10px] text-muted-foreground/40 ml-auto leading-relaxed text-right max-w-[180px] hidden sm:inline">
                {whyMatters.length > 60 ? whyMatters.slice(0, 60) + "..." : whyMatters}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
