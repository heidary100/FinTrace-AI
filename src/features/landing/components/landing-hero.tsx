import { Database, BarChart3, FileSearch, Shield } from "lucide-react";

const FEATURES = [
  { icon: Database, label: "SEC EDGAR Integration" },
  { icon: BarChart3, label: "Automated Ratio Analysis" },
  { icon: FileSearch, label: "XBRL Fact Extraction" },
  { icon: Shield, label: "Every Conclusion Cited" },
];

export function LandingHero() {
  return (
    <section className="relative flex flex-col items-center px-6 pt-28 pb-20 sm:pt-36 sm:pb-28 animate-fade-in-up">
      {/* Ambient glow */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[450px] rounded-full blur-3xl opacity-[0.10] pointer-events-none"
        style={{ background: "radial-gradient(circle, oklch(0.50 0.15 264) 0%, transparent 70%)" }}
      />

      <div className="relative max-w-3xl mx-auto text-center space-y-8 w-full">
        {/* Badge */}
        <span className="inline-flex items-center gap-2 rounded-full border border-border/40 bg-card/30 px-4 py-1.5 text-xs font-medium text-muted-foreground/70 backdrop-blur-sm tracking-wide">
          <span className="size-1.5 rounded-full bg-emerald-500/70" />
          University AI Lab · Research Prototype
        </span>

        {/* Name */}
        <h1 className="text-hero text-foreground tracking-tight">
          FinTrace<span className="text-muted-foreground/40 font-light"> AI</span>
        </h1>

        {/* Tagline */}
        <p className="text-lg sm:text-xl text-foreground/70 font-light max-w-2xl mx-auto leading-relaxed tracking-wide">
          Evidence-Based Autonomous Financial Intelligence
        </p>

        {/* Description */}
        <p className="text-sm text-muted-foreground/60 max-w-2xl mx-auto leading-relaxed">
          An autonomous financial intelligence platform that retrieves SEC regulatory filings,
          extracts structured financial information, performs quantitative analysis, and generates
          transparent, evidence-backed research reports. Every conclusion is traceable to its
          source data on the SEC EDGAR system.
        </p>

        {/* Feature badges */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          {FEATURES.map(({ icon: Icon, label }) => (
            <div
              key={label}
              className="inline-flex items-center gap-2 rounded-lg border border-border/30 bg-card/20 px-3.5 py-2 text-xs text-muted-foreground/60"
            >
              <Icon className="size-3.5 text-muted-foreground/40" />
              {label}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
