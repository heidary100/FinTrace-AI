"use client";

import { FileText, RotateCcw, AlertTriangle } from "lucide-react";
import { Sidebar } from "@/components/ui/analysis-sidebar";
import { AnalysisContent } from "@/components/ui/analysis-content";
import type { AgentReport } from "@/agents/framework";
import type { ActivityStep } from "@/types/agent-activity";
import type { ToolInvocationEvent } from "@/agents/financial-agent";
import type { CompanyProfile } from "@/services/company-profile";

interface AnalysisWorkspaceProps {
  report: AgentReport | null;
  loading: boolean;
  error: string | null;
  steps: ActivityStep[];
  invocations: ToolInvocationEvent[];
  profile: CompanyProfile | null;
  selectedTicker: string | null;
  totalDurationMs: number;
  onRetry: () => void;
}

/* ─── State components ───────────────── */

function ErrorState({ error, onRetry }: { error: string; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24">
      <div className="size-16 rounded-2xl border border-red-500/10 bg-red-500/5 flex items-center justify-center mb-6">
        <AlertTriangle className="size-7 text-red-400/60" />
      </div>
      <p className="text-base text-red-400/70 font-medium mb-2">Analysis Error</p>
      <p className="text-sm text-muted-foreground/50 max-w-md text-center leading-relaxed mb-6">{error}</p>
      <button onClick={onRetry} className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-white/[0.08] bg-white/[0.04] text-sm text-foreground/60 hover:bg-white/[0.08] transition-colors">
        <RotateCcw className="size-3.5" /> Retry Analysis
      </button>
    </div>
  );
}

/* ─── Main export ────────────────────── */

export function AnalysisWorkspace({
  report, loading, error, steps, invocations, profile, selectedTicker, totalDurationMs, onRetry,
}: AnalysisWorkspaceProps) {
  // Error blocks everything
  if (error) {
    return <div className="p-4 sm:p-5"><ErrorState error={error} onRetry={onRetry} /></div>;
  }

  // No data and not loading — show empty state
  if (!report && !loading) {
    return (
      <div className="p-4 sm:p-5">
        <div className="flex flex-col items-center justify-center py-24">
          <div className="size-16 rounded-2xl border border-dashed border-white/[0.06] flex items-center justify-center mb-6">
            <FileText className="size-7 text-muted-foreground/20" />
          </div>
          <p className="text-base text-muted-foreground/50 font-medium">No analysis data available</p>
          <p className="text-sm text-muted-foreground/30 mt-2">Select a company from the homepage to begin.</p>
        </div>
      </div>
    );
  }

  // Always render the layout — sections independently manage their own
  // skeleton/content state based on data availability.
  // No blocking guard: cards show skeletons until their data arrives.
  const isComplete = !!(!loading && report &&
    (report.executiveSummary?.length ?? 0) > 0 &&
    (report.revenueAnalysis?.conclusion?.length ?? 0) > 0 &&
    (report.profitability?.conclusion?.length ?? 0) > 0 &&
    (report.liquidity?.conclusion?.length ?? 0) > 0 &&
    (report.debtAnalysis?.conclusion?.length ?? 0) > 0 &&
    (report.growth?.conclusion?.length ?? 0) > 0 &&
    (report.recommendation?.rationale?.length ?? 0) > 0
  );

  return (
    <div className="p-4 sm:p-5">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5 max-w-6xl mx-auto">
        <div className="lg:col-span-1 lg:sticky lg:top-0 lg:self-start space-y-4">
          <Sidebar
            report={report}
            steps={steps}
            invocations={invocations}
            loading={loading}
            totalDurationMs={totalDurationMs}
            profile={profile}
            selectedTicker={selectedTicker}
          />
        </div>
        <div className="lg:col-span-2">
          <AnalysisContent
            report={report}
            loading={loading}
            isComplete={isComplete}
            cik={profile?.cik}
            ticker={selectedTicker ?? undefined}
          />
        </div>
      </div>
    </div>
  );
}
