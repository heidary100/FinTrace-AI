import { Database, FileSearch, BarChart3, FileText } from "lucide-react";

const METRICS = [
  { icon: Database, label: "SEC EDGAR Source" },
  { icon: FileSearch, label: "XBRL Extraction" },
  { icon: BarChart3, label: "Quantitative Computation" },
  { icon: FileText, label: "Cited Reports" },
];

export function LandingHero() {
  return (
    <section className="relative flex flex-col items-center px-6 pt-32 pb-28 sm:pt-44 sm:pb-36 overflow-hidden">
      {/* Animated ambient gradient */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] rounded-full blur-3xl opacity-[0.08] animate-pulse"
          style={{
            background:
              "radial-gradient(circle, oklch(0.55 0.15 264) 0%, oklch(0.45 0.10 240) 40%, transparent 70%)",
            animationDuration: "8s",
          }}
        />
        <div
          className="absolute bottom-1/4 right-1/4 w-[600px] h-[400px] rounded-full blur-3xl opacity-[0.05] animate-pulse"
          style={{
            background:
              "radial-gradient(circle, oklch(0.50 0.12 200) 0%, transparent 60%)",
            animationDuration: "12s",
            animationDelay: "2s",
          }}
        />
      </div>

      <div className="relative max-w-4xl mx-auto text-center space-y-10 w-full">
        {/* Badge */}
        <span className="inline-flex items-center gap-2 rounded-full border border-border/30 bg-card/20 px-4 py-1.5 text-xs font-medium text-muted-foreground/60 tracking-wide backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-emerald-500/60" />
          Autonomous Financial Analysis · Research Prototype
        </span>

        {/* Headline */}
        <h1 className="text-5xl sm:text-6xl lg:text-7xl font-serif font-semibold tracking-tight text-foreground/90 leading-[1.05]">
          Evidence-Based
          <br />
          Financial Analysis
        </h1>

        {/* Subtitle */}
        <p className="text-base sm:text-lg text-muted-foreground/60 max-w-3xl mx-auto leading-relaxed font-light tracking-wide">
          FinTrace AI autonomously retrieves SEC regulatory filings, extracts structured
          XBRL financial data, performs quantitative analysis, and produces transparent
          research outputs supported by verifiable evidence and full source traceability.
        </p>

        {/* Metrics row */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          {METRICS.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="inline-flex items-center gap-2.5 rounded-xl border border-border/20 bg-card/15 px-4 py-2.5 text-sm text-muted-foreground/50"
            >
              <Icon className="size-4 text-muted-foreground/35" />
              {label}
            </div>
          ))}
        </div>

        {/* Research note */}
        <p className="text-xs text-muted-foreground/30 pt-4 max-w-lg mx-auto leading-relaxed">
          A research prototype investigating autonomous,
          transparent, and reproducible financial analysis through structured
          SEC XBRL data retrieval and computational reasoning.
        </p>
      </div>
    </section>
  );
}
