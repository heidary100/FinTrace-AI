"use client";

import { ExecutiveBrief } from "@/components/ui/executive-brief";
import { ExecutionTimeline } from "@/components/ui/execution-timeline";
import { ResearchMetrics } from "@/components/ui/research-metrics";
import type { AgentReport } from "@/agents/framework";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";

interface SidebarProps {
  report: AgentReport | null;
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  loading: boolean;
  totalDurationMs: number;
}

const secLabel = "text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/50 mb-3";

export function Sidebar({ report, steps, invocations, loading, totalDurationMs }: SidebarProps) {
  return (
    <div className="space-y-4">
      {/* Executive Brief */}
      <div>
        <h3 className={secLabel}>Executive Brief</h3>
        <ExecutiveBrief
          report={report ?? {
            company: "", ticker: "", filingDate: "",
            companySnapshot: "", executiveSummary: "",
            businessOverview: { conclusion: "", evidence: [] },
            revenueAnalysis: { conclusion: "", evidence: [] },
            profitability: { conclusion: "", evidence: [] },
            liquidity: { conclusion: "", evidence: [] },
            debtAnalysis: { conclusion: "", evidence: [] },
            growth: { conclusion: "", evidence: [] },
            riskFactors: [], keyRatios: {},
            strengths: [], weaknesses: [],
            recommendation: { verdict: "hold", rationale: "" },
            confidenceScore: { score: 0, reasoning: "" },
          }}
          loading={!report || loading}
        />
      </div>

      {/* Progress */}
      <div>
        <h3 className={secLabel}>Progress</h3>
        <ExecutionTimeline steps={steps} invocations={invocations} loading={loading} />
      </div>

      {/* Pipeline Metrics */}
      {report && (
        <div>
          <h3 className={secLabel}>Pipeline Metrics</h3>
          <ResearchMetrics report={report} steps={steps} totalDurationMs={totalDurationMs} />
        </div>
      )}
    </div>
  );
}
