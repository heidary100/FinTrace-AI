"use client";

import { useState, useCallback } from "react";
import {
  ChevronDown, ChevronRight, TrendingUp, TrendingDown, Minus,
  FileText, ExternalLink, Copy, Check, BookOpen,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Evidence } from "@/agents/framework";

type TrendDirection = "up" | "down" | "flat";

interface EvidenceBackedInsightProps {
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

function padCik(cik: string): string {
  const cleaned = cik.replace(/^0*/, "");
  return cleaned.padStart(10, "0");
}

function buildSecUrl(cik: string, accession?: string): string {
  const padded = padCik(cik);
  if (accession) {
    const noDash = accession.replace(/-/g, "");
    return `https://www.sec.gov/Archives/edgar/data/${padded}/${noDash}/${noDash}-index.html`;
  }
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${padded}&type=10-K`;
}

function buildCitationText(evidence: Evidence, ticker?: string): string {
  const parts: string[] = [];
  if (ticker) parts.push(`[${ticker}]`);
  if (evidence.filingType) parts.push(evidence.filingType);
  if (evidence.filingDate) parts.push(evidence.filingDate);
  if (evidence.concept) parts.push(`Concept: ${evidence.concept}`);
  if (evidence.fiscalPeriod) parts.push(`Period: ${evidence.fiscalPeriod}`);
  if (evidence.value) parts.push(`Value: ${evidence.value}`);
  if (evidence.accessionNumber) parts.push(`Accession: ${evidence.accessionNumber}`);
  return parts.join(" | ");
}

/* ─── Sub-components ─────────────────────────── */

function SkeletonCard() {
  return (
    <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] overflow-hidden">
      <div className="p-3.5 space-y-3">
        <div className="flex items-center gap-2">
          <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
          <div className="h-3 w-32 rounded animate-skeleton bg-white/[0.06]" />
        </div>
        <div className="space-y-2 pl-6">
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "90%" }} />
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "75%" }} />
          <div className="h-2 rounded animate-skeleton bg-white/[0.06]" style={{ width: "60%" }} />
        </div>
      </div>
    </div>
  );
}

function EvidencePanelEntry({ evidence, cik, ticker }: { evidence: Evidence; cik?: string; ticker?: string }) {
  const [citationCopied, setCitationCopied] = useState(false);
  const secUrl = cik ? buildSecUrl(cik, evidence.accessionNumber) : "#";

  const handleCopy = useCallback(() => {
    const text = buildCitationText(evidence, ticker);
    navigator.clipboard.writeText(text).then(() => {
      setCitationCopied(true);
      setTimeout(() => setCitationCopied(false), 1500);
    });
  }, [evidence, ticker]);

  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.03] p-3 space-y-2">
      {/* Header: Filing type + date */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {evidence.filingType && (
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 uppercase font-mono">
              {evidence.filingType}
            </Badge>
          )}
          {evidence.filingDate && (
            <span className="text-[11px] text-muted-foreground/60">{evidence.filingDate}</span>
          )}
          {!evidence.filingType && !evidence.filingDate && (
            <span className="text-[11px] text-muted-foreground/40 italic">SEC Filing</span>
          )}
        </div>
        {evidence.accessionNumber && (
          <span className="text-[9px] font-mono text-muted-foreground/40 truncate max-w-[140px]" title={evidence.accessionNumber}>
            {evidence.accessionNumber}
          </span>
        )}
      </div>

      {/* Details grid */}
      <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        {evidence.concept && (
          <>
            <span className="text-muted-foreground/40">Concept</span>
            <span className="text-foreground/70 font-mono text-[11px]">{evidence.concept}</span>
          </>
        )}
        {evidence.value && (
          <>
            <span className="text-muted-foreground/40">Value</span>
            <span className="text-foreground/70 font-mono text-[11px]">{evidence.value}</span>
          </>
        )}
        {evidence.calculation && evidence.calculation !== "N/A" && (
          <>
            <span className="text-muted-foreground/40">Calculation</span>
            <span className="text-foreground/60 font-mono text-[10px]">{evidence.calculation}</span>
          </>
        )}
        {evidence.fiscalPeriod && (
          <>
            <span className="text-muted-foreground/40">Period</span>
            <span className="text-foreground/70">{evidence.fiscalPeriod}</span>
          </>
        )}
        {evidence.confidence != null && (
          <>
            <span className="text-muted-foreground/40">Confidence</span>
            <span className={cn(
              "font-semibold",
              evidence.confidence >= 0.7 ? "text-emerald-400/70" : evidence.confidence >= 0.4 ? "text-amber-400/70" : "text-red-400/70",
            )}>
              {Math.round(evidence.confidence * 100)}%
            </span>
          </>
        )}
      </div>

      {/* Data description */}
      {evidence.data && evidence.data !== evidence.value && (
        <p className="text-[11px] text-muted-foreground/50 leading-relaxed">{evidence.data}</p>
      )}

      {/* Actions */}
      <div className="flex items-center gap-2 pt-1">
        <a
          href={secUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[10px] text-blue-400/60 hover:text-blue-400 transition-colors"
        >
          <ExternalLink className="size-3" />
          View SEC Filing
        </a>
        <button
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[10px] text-muted-foreground/50 hover:text-foreground/60 transition-colors"
        >
          {citationCopied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
          {citationCopied ? "Copied" : "Copy Citation"}
        </button>
        {evidence.source && (
          <span className="text-[9px] text-muted-foreground/30 ml-auto truncate" title={evidence.source}>
            {evidence.source}
          </span>
        )}
      </div>
    </div>
  );
}

/* ─── Main component ─────────────────────────── */

export function EvidenceBackedInsight({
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
}: EvidenceBackedInsightProps) {
  const [expanded, setExpanded] = useState(defaultOpen);
  const [evidenceOpen, setEvidenceOpen] = useState(defaultOpen);
  const hasEvidence = evidence.length > 0;
  const TrendIcon = trend ? trendConfig[trend].icon : null;
  const trendClasses = trend ? trendConfig[trend].classes : "";

  if (loading) return <SkeletonCard />;

  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden transition-[border-color,background-color] duration-200 hover:border-white/[0.10]">
      {/* ── Header (always visible) ───────────────────────────── */}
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

      {/* ── Body (collapsible) ─────────────────────────────────── */}
      {expanded && (
        <div className="px-3.5 pb-3 space-y-3 animate-fade-in">
          {/* AI Explanation */}
          {conclusion ? (
            <p className="text-sm leading-relaxed text-foreground/70">{conclusion}</p>
          ) : (
            <div className="rounded bg-amber-500/5 border border-amber-500/10 px-3 py-2">
              <p className="text-xs text-amber-400/60 italic">
                No supporting SEC data was available for this section. The underlying XBRL concept may not be reported by this company or may use a non-standard tag.
              </p>
            </div>
          )}

          {/* Evidence Panel */}
          <div className="space-y-2">
            {/* Toggle */}
            <button
              onClick={() => setEvidenceOpen(!evidenceOpen)}
              className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40 hover:text-foreground/60 transition-colors"
            >
              <BookOpen className="size-3" />
              <span>SEC Evidence ({evidence.length})</span>
              {evidenceOpen ? (
                <ChevronDown className="size-3" />
              ) : (
                <ChevronRight className="size-3" />
              )}
            </button>

            {evidenceOpen && (
              <div className="space-y-2 animate-fade-in">
                {hasEvidence ? (
                  evidence.map((ev, i) => (
                    <EvidencePanelEntry key={i} evidence={ev} cik={cik} ticker={ticker} />
                  ))
                ) : (
                  <div className="rounded-lg border border-dashed border-white/[0.06] px-3 py-3">
                    <p className="text-xs text-muted-foreground/40 italic">
                      No SEC citations collected for this section. The data may be derived from computed ratios rather than directly reported values.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer: Metric + Trend */}
          {(metric || TrendIcon) && (
            <div className="flex items-center gap-2.5 pt-1 border-t border-white/[0.04]">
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
          )}
        </div>
      )}
    </div>
  );
}
