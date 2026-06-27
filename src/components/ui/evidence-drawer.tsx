"use client";

import { useState, useCallback } from "react";
import { X, Copy, Check, ExternalLink, FileText, Calculator, Database, Brain, ChevronDown, ChevronUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { Evidence } from "@/agents/framework";

interface EvidenceDrawerProps {
  open: boolean;
  onClose: () => void;
  evidence: Evidence[];
  cik?: string;
  ticker?: string;
}

function buildSecUrl(cik: string, accession?: string): string {
  const pad = (s: string) => s.padStart(10, "0");
  const cikPadded = cik.replace(/^0*/, "");
  try {
    const cikStr = pad(cikPadded ? cikPadded : cik);
    if (accession) {
      const accNoDash = accession.replace(/-/g, "");
      return `https://www.sec.gov/Archives/edgar/data/${cikStr}/${accNoDash}/${accNoDash}-index.html`;
    }
    return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cikStr}&type=10-K`;
  } catch {
    return "#";
  }
}

function buildXbrlUrl(cik: string, accession?: string): string {
  try {
    const cikPadded = cik.padStart(10, "0");
    if (accession) {
      return `https://www.sec.gov/cgi-bin/viewer?action=view&cik=${cikPadded}&accession_number=${accession}&xbrl_type=v`;
    }
    return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${cikPadded}&type=10-K`;
  } catch {
    return "#";
  }
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className="p-1 rounded hover:bg-white/[0.06] transition-colors text-muted-foreground/50 hover:text-foreground/60"
      title="Copy to clipboard"
    >
      {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
    </button>
  );
}

function EvidenceCard({ evidence, cik }: { evidence: Evidence; cik?: string }) {
  const [expanded, setExpanded] = useState(false);
  const hasSecFields = evidence.filingType || evidence.filingDate || evidence.concept || evidence.fiscalPeriod;
  const secUrl = cik ? buildSecUrl(cik, evidence.accessionNumber) : "#";
  const xbrlUrl = cik ? buildXbrlUrl(cik, evidence.accessionNumber) : "#";

  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      {/* Header */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="size-3.5 shrink-0 text-muted-foreground/50" />
          <span className="text-xs font-medium text-foreground/70 truncate">
            {evidence.source || "SEC Filing"}
          </span>
          {evidence.filingType && (
            <Badge variant="outline" className="text-[9px] px-1 py-0 uppercase">
              {evidence.filingType}
            </Badge>
          )}
        </div>
        {expanded ? (
          <ChevronUp className="size-3.5 shrink-0 text-muted-foreground/40" />
        ) : (
          <ChevronDown className="size-3.5 shrink-0 text-muted-foreground/40" />
        )}
      </button>

      {/* Body — collapsible */}
      {expanded && (
        <div className="px-3 pb-3 space-y-3 animate-fade-in">
          {/* SEC Filing Row */}
          <div className="grid grid-cols-[auto_1fr_auto] gap-x-2 gap-y-1.5 text-xs">
            {evidence.filingDate && (
              <>
                <span className="text-muted-foreground/50 shrink-0">Filing Date</span>
                <span className="text-foreground/70">{evidence.filingDate}</span>
                <CopyButton text={evidence.filingDate} />
              </>
            )}
            {evidence.fiscalPeriod && (
              <>
                <span className="text-muted-foreground/50 shrink-0">Period</span>
                <span className="text-foreground/70">{evidence.fiscalPeriod}</span>
                <CopyButton text={evidence.fiscalPeriod} />
              </>
            )}
            {evidence.concept && (
              <>
                <span className="text-muted-foreground/50 shrink-0">Concept</span>
                <span className="text-foreground/70 font-mono text-[11px]">{evidence.concept}</span>
                <CopyButton text={evidence.concept} />
              </>
            )}
            {evidence.value && (
              <>
                <span className="text-muted-foreground/50 shrink-0">Value</span>
                <span className="text-foreground/70 font-mono text-[11px]">{evidence.value}</span>
                <CopyButton text={evidence.value} />
              </>
            )}
            {evidence.confidence != null && (
              <>
                <span className="text-muted-foreground/50 shrink-0">Confidence</span>
                <span className="text-foreground/70">{Math.round(evidence.confidence * 100)}%</span>
                <CopyButton text={`${Math.round(evidence.confidence * 100)}%`} />
              </>
            )}
          </div>

          {/* Calculation */}
          {evidence.calculation && evidence.calculation !== "N/A" && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <Calculator className="size-3 text-muted-foreground/40" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  Calculation
                </span>
              </div>
              <code className="block text-[11px] font-mono text-foreground/60 bg-white/[0.03] rounded px-2 py-1.5 leading-relaxed">
                {evidence.calculation}
              </code>
            </div>
          )}

          {/* Data */}
          {evidence.data && evidence.data !== evidence.value && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <Database className="size-3 text-muted-foreground/40" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  Extracted Data
                </span>
              </div>
              <p className="text-[11px] text-foreground/60 leading-relaxed">{evidence.data}</p>
            </div>
          )}

          {/* Source */}
          {evidence.source && (
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <Brain className="size-3 text-muted-foreground/40" />
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  Source
                </span>
              </div>
              <p className="text-[11px] text-foreground/60">{evidence.source}</p>
            </div>
          )}

          {/* SEC Links */}
          {cik && (
            <div className="flex gap-2 pt-1">
              <a
                href={secUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[11px] text-blue-400/70 hover:text-blue-400 transition-colors"
              >
                <ExternalLink className="size-3" />
                View Filing
              </a>
              {evidence.accessionNumber && (
                <a
                  href={xbrlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[11px] text-blue-400/70 hover:text-blue-400 transition-colors"
                >
                  <ExternalLink className="size-3" />
                  View XBRL
                </a>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function EvidenceDrawer({ open, onClose, evidence, cik, ticker }: EvidenceDrawerProps) {
  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      {/* Drawer */}
      <div className="fixed right-0 top-0 bottom-0 z-50 w-[420px] max-w-[90vw] bg-[#0c0c14] border-l border-white/[0.06] shadow-2xl flex flex-col animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/[0.06] shrink-0">
          <div>
            <h3 className="text-sm font-semibold text-foreground/90">SEC Evidence</h3>
            <p className="text-[10px] text-muted-foreground/50 mt-0.5">
              {ticker && `${ticker} · `}{evidence.length} citation{evidence.length !== 1 ? "s" : ""}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-white/[0.06] transition-colors text-muted-foreground/50 hover:text-foreground/70"
            aria-label="Close evidence drawer"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {evidence.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="size-8 text-muted-foreground/20 mx-auto mb-3" />
              <p className="text-xs text-muted-foreground/40">No evidence available for this section.</p>
            </div>
          ) : (
            evidence.map((ev, i) => (
              <EvidenceCard key={i} evidence={ev} cik={cik} />
            ))
          )}
        </div>
      </div>
    </>
  );
}
