import { ArrowRight } from "lucide-react";

const STAGES = [
  { label: "SEC EDGAR", sub: "Company Facts API", color: "border-l-primary/30" },
  { label: "XBRL Parser", sub: "us-gaap Taxonomy", color: "border-l-blue-500/30" },
  { label: "Normalizer", sub: "Annual + Quarterly Fallback", color: "border-l-emerald-500/30" },
  { label: "Compute Engine", sub: "Ratios + Trends + Anomalies", color: "border-l-amber-500/30" },
  { label: "LLM Synthesizer", sub: "Structured Report Generation", color: "border-l-violet-500/30" },
];

export function TechPipeline() {
  return (
    <section className="px-4 sm:px-6 py-20 sm:py-28 border-t border-border/20">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl mb-16">
          <span className="text-[11px] font-mono font-semibold tracking-[0.15em] text-muted-foreground/40 uppercase">
            /04
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-foreground/85 mt-3">
            Technology Pipeline
          </h2>
          <p className="text-sm text-muted-foreground/60 mt-4 leading-relaxed">
            The analysis pipeline consists of five sequential stages, each producing structured
            data consumed by the next. The pipeline is fully observable — the intermediate state
            at each stage can be inspected independently.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {STAGES.map((stage, i) => (
            <div key={stage.label} className="relative">
              <div
                className={`rounded-xl border border-border/20 bg-card/10 p-4 h-full border-l-2 ${stage.color} hover:bg-card/20 transition-all duration-300`}
              >
                <span className="font-mono text-[10px] text-muted-foreground/30 tabular-nums">
                  {(i + 1).toString().padStart(2, "0")}
                </span>
                <h3 className="text-sm font-semibold text-foreground/80 mt-1.5">{stage.label}</h3>
                <p className="text-[11px] text-muted-foreground/45 mt-1 leading-relaxed">{stage.sub}</p>
              </div>
              {i < STAGES.length - 1 && (
                <ArrowRight className="hidden lg:block absolute -right-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/20 z-10" />
              )}
            </div>
          ))}
        </div>

        {/* Data flow note */}
        <div className="mt-8 rounded-xl border border-border/15 bg-card/8 p-4">
          <p className="text-xs text-muted-foreground/40 leading-relaxed text-center">
            All data flows unidirectionally. No stage modifies the output of a previous stage.
            The complete intermediate state is available for inspection at each stage boundary.
          </p>
        </div>
      </div>
    </section>
  );
}
