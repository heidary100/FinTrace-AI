"use client";

import ReactMarkdown from "react-markdown";
import {
  TrendingUp,
  Shield,
  Zap,
  AlertTriangle,
  BarChart3,
  FileWarning,
  Lightbulb,
  Target,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/ui/card";
import type { AgentReport } from "@/agents/framework";

interface ReportViewerProps {
  ticker: string;
  report: AgentReport;
}

const healthConfig: Record<
  AgentReport["financialHealth"],
  { label: string; color: string; bar: string }
> = {
  strong: { label: "Strong", color: "text-emerald-400", bar: "bg-emerald-500" },
  moderate: {
    label: "Moderate",
    color: "text-amber-400",
    bar: "bg-amber-500",
  },
  weak: { label: "Weak", color: "text-red-400", bar: "bg-red-500" },
  unknown: {
    label: "Unknown",
    color: "text-muted-foreground",
    bar: "bg-muted-foreground/40",
  },
};

const recConfig: Record<
  AgentReport["recommendation"],
  { label: string; classes: string }
> = {
  buy: { label: "BUY", classes: "bg-emerald-500/15 text-emerald-400 ring-emerald-500/30" },
  hold: {
    label: "HOLD",
    classes: "bg-amber-500/15 text-amber-400 ring-amber-500/30",
  },
  sell: { label: "SELL", classes: "bg-red-500/15 text-red-400 ring-red-500/30" },
  neutral: {
    label: "NEUTRAL",
    classes: "bg-muted text-muted-foreground ring-border",
  },
  unknown: {
    label: "—",
    classes: "bg-muted text-muted-foreground ring-border",
  },
};

const md = (text: string) => (
  <div className="text-sm leading-relaxed space-y-2 [&_h1]:text-lg [&_h1]:font-bold [&_h2]:text-base [&_h2]:font-semibold [&_h3]:text-sm [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_strong]:font-semibold [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_a]:text-primary [&_a]:underline">
    <ReactMarkdown>{text}</ReactMarkdown>
  </div>
);

export function ReportViewer({ ticker, report }: ReportViewerProps) {
  const health = healthConfig[report.financialHealth];
  const rec = recConfig[report.recommendation];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <CardTitle className="text-xl">
                {ticker.toUpperCase()} — Financial Analysis Report
              </CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                {report.company}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn("text-xs font-semibold tracking-widest uppercase rounded-full px-3 py-1 ring-1", rec.classes)}>
                {rec.label}
              </span>
              <span className={cn("text-xs font-semibold uppercase", health.color)}>
                {health.label}
              </span>
            </div>
          </div>
        </CardHeader>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Executive Summary */}
        <SectionCard icon={TrendingUp} title="Executive Summary" fullWidth>
          {md(report.summary)}
        </SectionCard>

        {/* Financial Health Score */}
        <SectionCard icon={Shield} title="Financial Health Score">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className={cn("h-3 flex-1 rounded-full bg-muted overflow-hidden")}>
                <div
                  className={cn("h-full rounded-full transition-all", health.bar)}
                  style={{
                    width:
                      report.financialHealth === "strong"
                        ? "85%"
                        : report.financialHealth === "moderate"
                          ? "55%"
                          : "25%",
                  }}
                />
              </div>
              <span className={cn("text-sm font-semibold", health.color)}>
                {health.label}
              </span>
            </div>
          </div>
        </SectionCard>

        {/* Strengths */}
        <SectionCard icon={Zap} title="Strengths">
          <ul className="space-y-1.5">
            {report.strengths.map((s, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500" />
                <span>{s}</span>
              </li>
            ))}
            {report.strengths.length === 0 && (
              <p className="text-sm text-muted-foreground italic">
                No strengths identified
              </p>
            )}
          </ul>
        </SectionCard>

        {/* Weaknesses */}
        <SectionCard icon={AlertTriangle} title="Weaknesses">
          <ul className="space-y-1.5">
            {report.weaknesses.map((w, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1 size-1.5 shrink-0 rounded-full bg-red-500" />
                <span>{w}</span>
              </li>
            ))}
            {report.weaknesses.length === 0 && (
              <p className="text-sm text-muted-foreground italic">
                No weaknesses identified
              </p>
            )}
          </ul>
        </SectionCard>

        {/* Risk Factors */}
        <SectionCard icon={FileWarning} title="Risk Factors" fullWidth>
          <ul className="space-y-1.5">
            {report.risks.map((r, i) => (
              <li key={i} className="flex items-start gap-2 text-sm">
                <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-amber-500" />
                <span>{r}</span>
              </li>
            ))}
            {report.risks.length === 0 && (
              <p className="text-sm text-muted-foreground italic">
                No risk factors identified
              </p>
            )}
          </ul>
        </SectionCard>

        {/* Recommendation + Confidence */}
        <SectionCard icon={Lightbulb} title="Recommendation">
          <div className="space-y-4">
            <span
              className={cn(
                "inline-block text-sm font-bold tracking-widest uppercase rounded-md px-3 py-1.5 ring-1",
                rec.classes,
              )}
            >
              {rec.label}
            </span>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Confidence</span>
                <span className="font-semibold tabular-nums">
                  {Math.round(report.confidence * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-primary transition-all"
                  style={{ width: `${report.confidence * 100}%` }}
                />
              </div>
            </div>
          </div>
        </SectionCard>

        {/* Financial Ratios placeholder — populated from enriched data */}
        <SectionCard icon={BarChart3} title="Financial Ratios">
          <p className="text-sm text-muted-foreground italic">
            Ratio details will appear when enriched financial data is provided.
          </p>
        </SectionCard>
      </div>
    </div>
  );
}

function SectionCard({
  icon: Icon,
  title,
  children,
  fullWidth,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  children: React.ReactNode;
  fullWidth?: boolean;
}) {
  return (
    <div className={fullWidth ? "lg:col-span-2" : undefined}>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Icon className="size-4 text-muted-foreground" />
            {title}
          </CardTitle>
        </CardHeader>
        <CardContent>{children}</CardContent>
      </Card>
    </div>
  );
}
