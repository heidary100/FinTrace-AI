export function LandingHero() {
  return (
    <section className="relative flex flex-col items-center px-4 sm:px-6 py-12 sm:py-16 overflow-hidden">
      {/* Static ambient gradient — subtler for presentation */}
      <div className="absolute inset-0 pointer-events-none">
        <div
          className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] rounded-full blur-3xl opacity-[0.04]"
          style={{
            background:
              "radial-gradient(circle, oklch(0.55 0.15 264) 0%, oklch(0.45 0.10 240) 40%, transparent 70%)",
          }}
        />
      </div>

      <div className="relative max-w-3xl mx-auto text-center space-y-6 w-full">
        {/* Badge */}
        <span className="inline-flex items-center gap-2 rounded-full border border-border/30 bg-card/20 px-4 py-1.5 text-xs font-medium text-muted-foreground/60 tracking-wide backdrop-blur-sm">
          <span className="size-1.5 rounded-full bg-emerald-500/60" />
          Autonomous Financial Analysis · Research Prototype
        </span>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-serif font-semibold tracking-tight text-foreground/90 leading-[1.1]">
          Evidence-Based
          <br />
          Financial Analysis
        </h1>

        {/* Subtitle */}
        <p className="text-sm sm:text-base text-muted-foreground/55 max-w-2xl mx-auto leading-relaxed font-light">
          Select a publicly traded company below to initiate an autonomous analysis.
          FinTrace retrieves the latest SEC filing, extracts structured XBRL financial data,
          computes quantitative metrics, and produces a fully cited research report.
        </p>
      </div>
    </section>
  );
}
