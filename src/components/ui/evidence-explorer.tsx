"use client";

import { useState, useCallback } from "react";
import {
  ChevronDown, ChevronRight, ExternalLink, Copy, Check,
  FileText, TrendingUp, DollarSign, Droplets, Scale,
  TrendingDown, Zap, Frown, BookOpen, AlertTriangle,
  Lightbulb, Building2, Search,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import type { AgentReport, Evidence, Insight } from "@/agents/framework";

interface EvidenceExplorerProps {
  report: AgentReport;
  cik?: string;
  ticker?: string;
  loading?: boolean;
}

/* ─── Helpers ─────────────────────────────── */

function padCik(cik: string): string {
  const cleaned = cik.replace(/^0*/, "");
  return cleaned.padStart(10, "0");
}

function buildFilingUrl(cik: string, accession?: string): string {
  const padded = padCik(cik);
  if (accession) {
    const noDash = accession.replace(/-/g, "");
    return `https://www.sec.gov/Archives/edgar/data/${padded}/${noDash}/${noDash}-index.html`;
  }
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${padded}&type=10-K`;
}

function buildXbrlViewerUrl(cik: string, accession?: string): string {
  const padded = padCik(cik);
  if (accession) {
    return `https://www.sec.gov/cgi-bin/viewer?action=view&cik=${padded}&accession_number=${accession}&xbrl_type=v`;
  }
  return `https://www.sec.gov/cgi-bin/browse-edgar?action=getcompany&CIK=${padded}&type=10-K`;
}

function formatValue(val?: string): string {
  if (!val || val === "") return "—";
  const num = Number(val.replace(/[^0-9.-]/g, ""));
  if (isNaN(num)) return val;
  if (Math.abs(num) >= 1_000_000_000) return `${(num / 1_000_000_000).toFixed(2)}B`;
  if (Math.abs(num) >= 1_000_000) return `${(num / 1_000_000).toFixed(2)}M`;
  if (Math.abs(num) >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return num.toLocaleString();
}

/* ─── Section type for the explorer ──────── */

interface EvidenceSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  conclusion: string;
  evidence: Evidence[];
  confidence?: number;
  variant?: "insight" | "text" | "list";
}

function buildSections(report: AgentReport): EvidenceSection[] {
  const withEvidence: EvidenceSection[] = [
    { id: "business-overview", label: "Business Overview", icon: Building2, ...report.businessOverview, variant: "insight" },
    { id: "revenue-analysis", label: "Revenue Analysis", icon: TrendingUp, ...report.revenueAnalysis, variant: "insight" },
    { id: "profitability", label: "Profitability", icon: DollarSign, ...report.profitability, variant: "insight" },
    { id: "liquidity", label: "Liquidity", icon: Droplets, ...report.liquidity, variant: "insight" },
    { id: "debt-analysis", label: "Debt Analysis", icon: Scale, ...report.debtAnalysis, variant: "insight" },
    { id: "growth", label: "Growth", icon: TrendingDown, ...report.growth, variant: "insight" },
  ];

  const strengths: EvidenceSection[] = (report.strengths ?? []).map((s, i) => ({
    id: `strength-${i}`,
    label: `Strength ${i + 1}`,
    icon: Zap,
    ...s,
    variant: "insight" as const,
    confidence: 0.85,
  }));

  const weaknesses: EvidenceSection[] = (report.weaknesses ?? []).map((w, i) => ({
    id: `weakness-${i}`,
    label: `Weakness ${i + 1}`,
    icon: Frown,
    ...w,
    variant: "insight" as const,
    confidence: 0.7,
  }));

  const textSections: EvidenceSection[] = [
    {
      id: "executive-summary", label: "Executive Summary", icon: FileText,
      conclusion: report.executiveSummary, evidence: [], variant: "text",
    },
    {
      id: "risk-factors", label: "Risk Factors", icon: AlertTriangle,
      conclusion: report.riskFactors.length > 0 ? report.riskFactors.join(". ") : "No risk factors identified.",
      evidence: [], variant: "list",
    },
    {
      id: "recommendation", label: "Recommendation", icon: Lightbulb,
      conclusion: report.recommendation.rationale, evidence: [], variant: "text",
      confidence: report.confidenceScore.score,
    },
  ];

  return [...withEvidence, ...strengths, ...weaknesses, ...textSections];
}

/* ─── Sub-components ─────────────────────── */

function CopyButton({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={cn("p-0.5 rounded hover:bg-white/[0.06] transition-colors text-muted-foreground/30 hover:text-foreground/50", className)}
      title="Copy"
    >
      {copied ? <Check className="size-2.5 text-emerald-400" /> : <Copy className="size-2.5" />}
    </button>
  );
}

function EvidenceCard({ evidence, cik }: { evidence: Evidence; cik?: string }) {
  const [expanded, setExpanded] = useState(false);
  const filingUrl = cik ? buildFilingUrl(cik, evidence.accessionNumber) : "#";
  const xbrlUrl = cik ? buildXbrlViewerUrl(cik, evidence.accessionNumber) : "#";

  const significance = evidence.data && evidence.data !== evidence.value
    ? evidence.data
    : evidence.source
      ? `Reported under ${evidence.concept ?? "XBRL concept"} — referenced in SEC ${evidence.filingType ?? "filing"}`
      : null;

  return (
    <div className={cn(
      "rounded-lg border transition-[border-color,background-color] duration-200",
      expanded
        ? "border-white/[0.1] bg-white/[0.03]"
        : "border-white/[0.04] bg-white/[0.01] hover:border-white/[0.08] hover:bg-white/[0.02]",
    )}>
      {/* ── Collapsed header ──────────────────── */}
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-3 py-2 text-left"
      >
        {/* Type badge */}
        {evidence.filingType ? (
          <Badge variant="outline" className="text-[8px] px-1.5 py-0 uppercase font-mono shrink-0">
            {evidence.filingType}
          </Badge>
        ) : (
          <FileText className="size-3 text-muted-foreground/30 shrink-0" />
        )}

        {/* Concept + value */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {evidence.concept && (
            <span className="text-[11px] font-mono text-foreground/70 truncate">{evidence.concept}</span>
          )}
          {evidence.value && (
            <>
              <span className="text-muted-foreground/20 shrink-0">=</span>
              <span className="text-[11px] font-mono font-semibold text-foreground/80 tabular-nums shrink-0">
                {formatValue(evidence.value)}
              </span>
            </>
          )}
        </div>

        {/* Date */}
        {evidence.filingDate && (
          <span className="text-[10px] text-muted-foreground/40 whitespace-nowrap shrink-0">{evidence.filingDate}</span>
        )}

        {/* Confidence dot */}
        {evidence.confidence != null && (
          <span className={cn(
            "size-1.5 rounded-full shrink-0",
            evidence.confidence >= 0.7 ? "bg-emerald-400/60" :
            evidence.confidence >= 0.4 ? "bg-amber-400/60" : "bg-red-400/60",
          )} />
        )}

        {/* Expand icon */}
        {expanded ? (
          <ChevronDown className="size-3 text-muted-foreground/30 shrink-0" />
        ) : (
          <ChevronRight className="size-3 text-muted-foreground/30 shrink-0" />
        )}
      </button>

      {/* ── Expanded body ─────────────────────── */}
      {expanded && (
        <div className="px-3 pb-3 space-y-3 animate-fade-in border-t border-white/[0.04] pt-2.5">
          {/* Detail grid */}
          <div className="grid grid-cols-[auto_1fr_auto] sm:gap-x-3 gap-y-1.5 text-[11px]">
            {evidence.filingDate && (
              <>
                <span className="text-muted-foreground/40">Filing Date</span>
                <span className="text-foreground/70">{evidence.filingDate}</span>
                <CopyButton text={evidence.filingDate} />
              </>
            )}
            {evidence.fiscalPeriod && (
              <>
                <span className="text-muted-foreground/40">Period</span>
                <span className="text-foreground/70">{evidence.fiscalPeriod}</span>
                <CopyButton text={evidence.fiscalPeriod} />
              </>
            )}
            {evidence.accessionNumber && (
              <>
                <span className="text-muted-foreground/40">Accession</span>
                <span className="text-foreground/60 font-mono text-[10px] truncate">{evidence.accessionNumber}</span>
                <CopyButton text={evidence.accessionNumber} />
              </>
            )}
            {evidence.concept && (
              <>
                <span className="text-muted-foreground/40">XBRL Concept</span>
                <span className="text-foreground/70 font-mono text-[11px] break-all">{evidence.concept}</span>
                <CopyButton text={evidence.concept} />
              </>
            )}
            {evidence.value && (
              <>
                <span className="text-muted-foreground/40">Raw Value</span>
                <span className="text-foreground/70 font-mono text-[11px]">{evidence.value}</span>
                <CopyButton text={evidence.value} />
              </>
            )}
            {evidence.calculation && evidence.calculation !== "N/A" && (
              <>
                <span className="text-muted-foreground/40">Calculation</span>
                <span className="text-foreground/60 font-mono text-[10px] leading-relaxed">{evidence.calculation}</span>
                <CopyButton text={evidence.calculation} />
              </>
            )}
            {evidence.confidence != null && (
              <>
                <span className="text-muted-foreground/40">Confidence</span>
                <Badge
                  variant={evidence.confidence >= 0.7 ? "success" : evidence.confidence >= 0.4 ? "warning" : "default"}
                  className="text-[9px] px-1.5 py-0 justify-self-start"
                >
                  {Math.round(evidence.confidence * 100)}%
                </Badge>
                <span />
              </>
            )}
          </div>

          {/* Why this matters */}
          {significance && (
            <div className="bg-white/[0.02] rounded px-2.5 py-2">
              <div className="flex items-center gap-1.5 mb-1">
                <BookOpen className="size-2.5 text-muted-foreground/40" />
                <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  Why This Matters
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground/60 leading-relaxed">{significance}</p>
            </div>
          )}

          {/* Source attribution */}
          {evidence.source && (
            <p className="text-[9px] text-muted-foreground/30 italic">{evidence.source}</p>
          )}

          {/* SEC links */}
          {cik && (
            <div className="flex items-center gap-3 pt-1">
              <a
                href={filingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10px] text-blue-400/60 hover:text-blue-400 transition-colors"
              >
                <ExternalLink className="size-3" />
                View SEC Filing
              </a>
              {evidence.accessionNumber && (
                <a
                  href={xbrlUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[10px] text-blue-400/60 hover:text-blue-400 transition-colors"
                >
                  <ExternalLink className="size-3" />
                  View XBRL Viewer
                </a>
              )}
              <CopyButton
                text={`${evidence.filingType ?? ""} ${evidence.filingDate ?? ""} ${evidence.concept ?? ""} ${evidence.value ?? ""}`}
                className="ml-auto"
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Section group ───────────────────────── */

function SectionGroup({
  section,
  defaultOpen,
  cik,
}: {
  section: EvidenceSection;
  defaultOpen: boolean;
  cik?: string;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const Icon = section.icon;
  const hasEvidence = section.evidence.length > 0;

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden hover:border-white/[0.09] transition-colors">
      {/* ── Section header ──────────────────── */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-white/[0.02] transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex size-7 shrink-0 items-center justify-center rounded-md bg-white/[0.04] ring-1 ring-white/[0.06]">
            <Icon className="size-3.5 text-muted-foreground/50" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground/80">{section.label}</span>
              {section.confidence != null && (
                <Badge
                  variant={section.confidence >= 0.7 ? "success" : section.confidence >= 0.4 ? "warning" : "default"}
                  className="text-[8px] px-1.5 py-0"
                >
                  {Math.round(section.confidence * 100)}%
                </Badge>
              )}
            </div>
            {hasEvidence && (
              <span className="text-[10px] text-muted-foreground/40">
                {section.evidence.length} supporting evidence citation{section.evidence.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {open ? (
            <ChevronDown className="size-3.5 text-muted-foreground/40" />
          ) : (
            <ChevronRight className="size-3.5 text-muted-foreground/40" />
          )}
        </div>
      </button>

      {/* ── Expanded content ────────────────── */}
      {open && (
        <div className="px-4 pb-4 space-y-3 animate-fade-in border-t border-white/[0.04] pt-3">
          {/* AI conclusion / insight statement */}
          {section.conclusion ? (
            <div className="rounded-lg bg-white/[0.02] border border-white/[0.04] px-3 py-2.5">
              <div className="flex items-center gap-1.5 mb-1">
                {section.variant === "insight" && <Zap className="size-2.5 text-amber-400/50" />}
                <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                  AI {section.variant === "insight" ? "Analysis" : "Statement"}
                </span>
              </div>
              <p className="text-[13px] text-foreground/70 leading-relaxed">{section.conclusion}</p>
            </div>
          ) : (
            !hasEvidence && (
              <div className="rounded-lg bg-white/[0.02] border border-dashed border-white/[0.04] px-3 py-2.5">
                <p className="text-xs text-muted-foreground/40 italic">No analysis available for this section.</p>
              </div>
            )
          )}

          {/* Evidence cards */}
          {hasEvidence ? (
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/40">
                <BookOpen className="size-2.5" />
                <span>Supporting Evidence</span>
                <span className="text-muted-foreground/20">·</span>
                <span className="font-mono text-muted-foreground/30">{section.evidence.length}</span>
              </div>
              {section.evidence.map((ev, i) => (
                <EvidenceCard key={i} evidence={ev} cik={cik} />
              ))}
            </div>
          ) : (
            section.conclusion && (
              <div className="rounded-lg border border-dashed border-white/[0.04] px-3 py-2.5">
                <p className="text-[11px] text-muted-foreground/40 italic">
                  This statement is based on overall computed metrics rather than a single SEC citation.
                </p>
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Skeleton ────────────────────────────── */

function SkeletonExplorer() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 px-1">
        <div className="size-4 rounded animate-skeleton bg-white/[0.06]" />
        <div className="h-3 w-40 rounded animate-skeleton bg-white/[0.06]" />
      </div>
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-xl border border-white/[0.04] bg-white/[0.01] p-4 space-y-3">
          <div className="flex items-center gap-3">
            <div className="size-7 rounded-md animate-skeleton bg-white/[0.06]" />
            <div className="space-y-1.5">
              <div className="h-3 w-28 rounded animate-skeleton bg-white/[0.06]" />
              <div className="h-2 w-20 rounded animate-skeleton bg-white/[0.06]" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ─── Main export ─────────────────────────── */

export function EvidenceExplorer({ report, cik, ticker, loading }: EvidenceExplorerProps) {
  const [searchQuery, setSearchQuery] = useState("");

  const sections = buildSections(report);
  const totalEvidence = sections.reduce((sum, s) => sum + s.evidence.length, 0);
  const sectionsWithEvidence = sections.filter((s) => s.evidence.length > 0).length;

  const filtered = searchQuery.trim()
    ? sections
        .map((s) => ({
          ...s,
          evidence: s.evidence.filter(
            (e) =>
              (e.concept?.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (e.filingType?.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (e.fiscalPeriod?.toLowerCase().includes(searchQuery.toLowerCase())) ||
              (e.value?.toLowerCase().includes(searchQuery.toLowerCase())) ||
              s.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
              s.conclusion.toLowerCase().includes(searchQuery.toLowerCase()),
          ),
        }))
        .filter((s) => s.evidence.length > 0 || s.label.toLowerCase().includes(searchQuery.toLowerCase()) || s.conclusion.toLowerCase().includes(searchQuery.toLowerCase()))
    : sections;

  if (loading) return <SkeletonExplorer />;

  return (
    <div className="space-y-4">
      {/* ── Header ────────────────────────────── */}
      <div className="flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2">
          <BookOpen className="size-3.5 text-muted-foreground/40" />
          <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50">
            Evidence Explorer
          </span>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground/40">
          <span>{sectionsWithEvidence}/{sections.length} sections with citations</span>
          <span className="text-muted-foreground/20">·</span>
          <span className="font-mono tabular-nums">{totalEvidence} total citations</span>
        </div>
      </div>

      {/* ── Search ────────────────────────────── */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground/30" />
        <input
          type="text"
          placeholder="Search by XBRL concept, value, filing type, or section name..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full h-9 pl-9 pr-3 rounded-lg border border-white/[0.06] bg-white/[0.02] text-sm text-foreground/70 placeholder:text-muted-foreground/30 focus:outline-none focus:border-white/[0.12] focus:bg-white/[0.03] transition-colors duration-200"
        />
      </div>

      {/* ── Sections ──────────────────────────── */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Search className="size-8 text-muted-foreground/15 mb-4" />
          <p className="text-sm text-muted-foreground/40">No evidence matches your search criteria.</p>
          <p className="text-xs text-muted-foreground/25 mt-1">Try a different XBRL concept name or filing type.</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((section) => (
            <SectionGroup
              key={section.id}
              section={section}
              defaultOpen={section.evidence.length > 0 || !!section.conclusion}
              cik={cik}
            />
          ))}
        </div>
      )}

      {/* ── Footer ────────────────────────────── */}
      <div className="rounded-lg border border-white/[0.04] bg-white/[0.01] px-3 py-2.5">
        <p className="text-[10px] text-muted-foreground/30 leading-relaxed">
          Every AI-generated statement in this report is linked to underlying SEC evidence.
          {ticker && <> All citations reference {ticker} filings filed with the U.S. Securities and Exchange Commission.</>}
          {" "}Click "View SEC Filing" to open the original document.
        </p>
      </div>
    </div>
  );
}
