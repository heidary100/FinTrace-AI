"use client";

import {
  FileText,
  BarChart3,
  TrendingUp,
  DollarSign,
  Droplets,
  Scale,
  TrendingDown,
  AlertTriangle,
  Lightbulb,
} from "lucide-react";
import { Accordion } from "@/components/ui/accordion";
import { FinancialInsightCard } from "@/components/ui/financial-insight-card";
import { ExecutiveBrief } from "@/components/ui/executive-brief";
import type { AgentReport, Insight } from "@/agents/framework";

interface ReportViewerProps {
  ticker: string;
  report: AgentReport;
  cik?: string;
  loading?: boolean;
}

function hasContent(insight: Insight): boolean {
  return insight.conclusion.length > 0 || insight.evidence.length > 0;
}

function buildMetric(report: AgentReport, key: string): { label: string; value: string } | undefined {
  const ratio = report.keyRatios?.[key];
  if (!ratio) return undefined;
  const labelMap: Record<string, string> = {
    netProfitMargin: "Net Margin",
    returnOnAssets: "ROA",
    returnOnEquity: "ROE",
    debtToEquity: "D/E",
    assetTurnover: "Asset Turnover",
    operatingCashFlowRatio: "OCF Ratio",
  };
  return { label: labelMap[key] ?? key, value: ratio.value };
}

function deriveTrend(conclusion: string): "up" | "down" | "flat" | undefined {
  if (!conclusion) return undefined;
  const lower = conclusion.toLowerCase();
  const upWords = ["increased", "grew", "rose", "expanded", "improved", "higher", "growth", "positive", "strong"];
  const downWords = ["decreased", "declined", "fell", "dropped", "contracted", "deteriorated", "lower", "negative", "weak"];
  const up = upWords.some((w) => lower.includes(w));
  const down = downWords.some((w) => lower.includes(w));
  if (up && !down) return "up";
  if (down && !up) return "down";
  return "flat";
}

export function ReportViewer({ ticker, report, cik, loading = false }: ReportViewerProps) {
  const reportLoaded = !loading && !!report.executiveSummary;

  const sections = [
    {
      id: "executive-summary",
      title: "Executive Summary",
      icon: FileText,
      defaultOpen: true,
      content: (
        <FinancialInsightCard
          title="Executive Summary"
          icon={FileText}
          conclusion={report.executiveSummary}
          evidence={[]}
          loading={!reportLoaded && !report.executiveSummary}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "financial-health",
      title: "Financial Health",
      icon: BarChart3,
      content: (
        <FinancialInsightCard
          title="Financial Health"
          icon={BarChart3}
          conclusion={report.businessOverview.conclusion}
          evidence={report.businessOverview.evidence}
          loading={!reportLoaded && !hasContent(report.businessOverview)}
          metric={buildMetric(report, "netProfitMargin") ?? buildMetric(report, "debtToEquity")}
          trend={deriveTrend(report.businessOverview.conclusion)}
          confidence={report.confidenceScore.score}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "revenue-analysis",
      title: "Revenue Analysis",
      icon: TrendingUp,
      content: (
        <FinancialInsightCard
          title="Revenue Analysis"
          icon={TrendingUp}
          conclusion={report.revenueAnalysis.conclusion}
          evidence={report.revenueAnalysis.evidence}
          loading={!reportLoaded && !hasContent(report.revenueAnalysis)}
          metric={buildMetric(report, "netProfitMargin")}
          trend={deriveTrend(report.revenueAnalysis.conclusion)}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "profitability",
      title: "Profitability",
      icon: DollarSign,
      content: (
        <FinancialInsightCard
          title="Profitability"
          icon={DollarSign}
          conclusion={report.profitability.conclusion}
          evidence={report.profitability.evidence}
          loading={!reportLoaded && !hasContent(report.profitability)}
          metric={buildMetric(report, "returnOnEquity") ?? buildMetric(report, "returnOnAssets")}
          trend={deriveTrend(report.profitability.conclusion)}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "liquidity",
      title: "Liquidity",
      icon: Droplets,
      content: (
        <FinancialInsightCard
          title="Liquidity"
          icon={Droplets}
          conclusion={report.liquidity.conclusion}
          evidence={report.liquidity.evidence}
          loading={!reportLoaded && !hasContent(report.liquidity)}
          metric={buildMetric(report, "operatingCashFlowRatio")}
          trend={deriveTrend(report.liquidity.conclusion)}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "debt",
      title: "Debt Analysis",
      icon: Scale,
      content: (
        <FinancialInsightCard
          title="Debt Analysis"
          icon={Scale}
          conclusion={report.debtAnalysis.conclusion}
          evidence={report.debtAnalysis.evidence}
          loading={!reportLoaded && !hasContent(report.debtAnalysis)}
          metric={buildMetric(report, "debtToEquity")}
          trend={deriveTrend(report.debtAnalysis.conclusion)}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "growth",
      title: "Growth",
      icon: TrendingDown,
      content: (
        <FinancialInsightCard
          title="Growth"
          icon={TrendingDown}
          conclusion={report.growth.conclusion}
          evidence={report.growth.evidence}
          loading={!reportLoaded && !hasContent(report.growth)}
          metric={buildMetric(report, "assetTurnover")}
          trend={deriveTrend(report.growth.conclusion)}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "risk-factors",
      title: "Risk Factors",
      icon: AlertTriangle,
      content: (
        <FinancialInsightCard
          title="Risk Factors"
          icon={AlertTriangle}
          conclusion={report.riskFactors.length > 0 ? report.riskFactors.join(". ") : "No risk factors identified."}
          evidence={[]}
          loading={!reportLoaded && report.riskFactors.length === 0}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
    {
      id: "recommendation",
      title: "Recommendation",
      icon: Lightbulb,
      content: (
        <FinancialInsightCard
          title="Recommendation"
          icon={Lightbulb}
          conclusion={report.recommendation.rationale}
          evidence={[]}
          loading={!reportLoaded}
          cik={cik}
          ticker={ticker}
        />
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Executive Brief */}
      {reportLoaded && <ExecutiveBrief report={report} />}

      {/* Strengths & Weaknesses */}
      {(reportLoaded || report.strengths.length > 0 || report.weaknesses.length > 0) && (
        <div className="px-4 py-2 space-y-2">
          {report.strengths.map((s, i) => (
            <FinancialInsightCard
              key={`strength-${i}`}
              title={`Strength ${i + 1}`}
              icon={Zap}
              conclusion={s.conclusion}
              evidence={s.evidence}
              loading={!reportLoaded && !s.conclusion}
              trend="up"
              confidence={0.85}
              cik={cik}
              ticker={ticker}
            />
          ))}
          {report.weaknesses.map((w, i) => (
            <FinancialInsightCard
              key={`weakness-${i}`}
              title={`Weakness ${i + 1}`}
              icon={Frown}
              conclusion={w.conclusion}
              evidence={w.evidence}
              loading={!reportLoaded && !w.conclusion}
              trend="down"
              confidence={0.7}
              cik={cik}
              ticker={ticker}
            />
          ))}
        </div>
      )}

      {/* Report Sections Accordion */}
      <Accordion items={sections} allowMultiple />
    </div>
  );
}

function Zap({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
    </svg>
  );
}

function Frown({ className }: { className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
      <circle cx="12" cy="12" r="10" />
      <path d="M16 16s-1.5-2-4-2-4 2-4 2" />
      <line x1="9" y1="9" x2="9.01" y2="9" />
      <line x1="15" y1="9" x2="15.01" y2="9" />
    </svg>
  );
}
