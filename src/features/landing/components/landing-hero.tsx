import { Landmark, Bot, BarChart3, FileText } from "lucide-react";

const BADGES = [
  { icon: Landmark, label: "SEC EDGAR Data Source" },
  { icon: Bot, label: "Autonomous Agent Architecture" },
  { icon: BarChart3, label: "Tool-based Reasoning" },
  { icon: FileText, label: "Evidence-backed Outputs" },
];

export function LandingHero() {
  return (
    <section className="relative flex flex-col items-center px-6 pt-28 pb-24 sm:pt-36 sm:pb-32 animate-fade-in-up">
      {/* Ambient glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full blur-3xl opacity-[0.15] pointer-events-none"
        style={{ background: "radial-gradient(circle, oklch(0.55 0.2 264) 0%, transparent 70%)" }}
      />

      <div className="relative max-w-3xl mx-auto text-center space-y-7 w-full">
        <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Autonomous Financial Analysis System
        </span>

        <h1 className="text-hero text-foreground">
          FinanceAgent
        </h1>

        <p className="text-xl text-foreground/80 font-light max-w-2xl mx-auto leading-relaxed">
          An autonomous AI agent for financial analysis of SEC filings
        </p>

        <p className="text-body text-muted-foreground max-w-2xl mx-auto leading-relaxed">
          FinanceAgent is a research system that autonomously retrieves SEC filings,
          extracts structured financial data, computes analytical metrics, and produces
          evidence-backed investment reports using multi-step tool-based reasoning.
          It is not a conversational interface — it is a pipeline of retrieval,
          computation, and synthesis steps executed by an AI agent.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          {BADGES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="glass-card glass-card-hover flex items-center gap-2 px-4 py-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <Icon className="size-4 text-primary/80" />
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
