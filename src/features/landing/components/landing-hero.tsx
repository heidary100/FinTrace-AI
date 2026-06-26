import { Landmark, Bot, Wrench, FileCheck2 } from "lucide-react";

const BADGES = [
  { icon: Landmark, label: "SEC Filings Powered" },
  { icon: Bot, label: "Multi-step AI Agent" },
  { icon: Wrench, label: "Tool-based Reasoning" },
  { icon: FileCheck2, label: "Evidence-based Reports" },
];

export function LandingHero() {
  return (
    <section className="relative flex flex-col items-center px-6 pt-24 pb-20 sm:pt-32 sm:pb-28">
      {/* Ambient glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: "radial-gradient(circle, oklch(0.55 0.2 264) 0%, transparent 70%)" }}
      />

      <div className="relative max-w-3xl mx-auto text-center space-y-8 w-full">
        <span className="inline-flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-4 py-1.5 text-xs font-medium text-muted-foreground backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
          Autonomous Financial Intelligence System
        </span>

        <h1 className="font-serif text-5xl sm:text-6xl font-semibold tracking-tight leading-[1.05]">
          FinanceAgent
        </h1>

        <p className="text-xl text-muted-foreground font-light max-w-2xl mx-auto leading-relaxed">
          Autonomous Financial Intelligence System
        </p>

        <p className="text-base text-foreground/70 max-w-2xl mx-auto leading-relaxed">
          Analyze SEC filings using an autonomous AI agent that plans, retrieves,
          and executes financial analysis workflows.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-6">
          {BADGES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="flex items-center gap-2 rounded-lg border border-border/50 bg-card/40 px-4 py-2 text-sm text-muted-foreground backdrop-blur-sm transition-all hover:border-border hover:bg-card/70 hover:text-foreground"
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
