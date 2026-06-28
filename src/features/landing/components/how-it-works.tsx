import { Search, Database, BarChart3, FileText, ArrowRight } from "lucide-react";

const STEPS = [
  {
    icon: Search,
    number: "01",
    title: "Retrieve",
    description:
      "Identify the target company via SEC Central Index Key (CIK) and fetch structured company facts from the SEC EDGAR XBRL API. All requests include required User-Agent headers and respect rate limits.",
    detail: "SEC EDGAR Company Facts API",
  },
  {
    icon: Database,
    number: "02",
    title: "Extract",
    description:
      "Parse the us-gaap taxonomy tree using prioritized concept mappings. Each financial metric is located through multiple equivalent XBRL tags with automatic fallback ordering to maximize data coverage.",
    detail: "Multi-tag XBRL Parsing",
  },
  {
    icon: BarChart3,
    number: "03",
    title: "Compute",
    description:
      "Normalize annual filings, compute derived values where direct data is unavailable, calculate six standard financial ratios, and analyze year-over-year trends with anomaly detection.",
    detail: "Quantitative Analysis Engine",
  },
  {
    icon: FileText,
    number: "04",
    title: "Report",
    description:
      "Synthesize all metrics, trends, and risk signals into a structured report where every conclusion cites its SEC source. Confidence scores are computed from data completeness, not subjective assessment.",
    detail: "Evidence-Backed Report Generation",
  },
];

export function HowItWorks() {
  return (
    <section className="px-4 sm:px-6 py-20 sm:py-28 border-t border-border/20">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl mb-16">
          <span className="text-[11px] font-mono font-semibold tracking-[0.15em] text-muted-foreground/40 uppercase">
            /02
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-foreground/85 mt-3">
            How the Pipeline Works
          </h2>
          <p className="text-sm text-muted-foreground/60 mt-4 leading-relaxed">
            FinTrace AI operates as a deterministic four-stage pipeline. Each stage consumes
            structured data from the previous stage and produces typed outputs consumed by the next.
            No stage relies on parametric model knowledge for financial facts.
          </p>
        </div>

        <div className="relative">
          {/* Connecting line */}
          <div className="absolute left-[23px] top-12 bottom-12 w-px bg-gradient-to-b from-primary/20 via-primary/10 to-transparent hidden sm:block" />

          <div className="space-y-8">
            {STEPS.map(({ icon: Icon, number, title, description, detail }, i) => (
              <div key={number} className="relative flex items-start gap-4 sm:gap-6 group">
                {/* Step indicator */}
                <div className="relative z-10 flex size-[46px] shrink-0 items-center justify-center rounded-2xl border border-border/25 bg-card/20 group-hover:bg-card/30 group-hover:border-border/35 transition-all duration-300">
                  <Icon className="size-5 text-muted-foreground/50" />
                </div>

                {/* Content */}
                <div className="min-w-0 flex-1 pt-2">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground/30 tabular-nums">
                      {number}
                    </span>
                    <h3 className="text-base font-semibold text-foreground/80">{title}</h3>
                    <ArrowRight className="size-3.5 text-muted-foreground/20 ml-auto hidden sm:block" />
                  </div>
                  <p className="text-[13px] text-muted-foreground/55 leading-relaxed max-w-xl">
                    {description}
                  </p>
                  <span className="inline-block mt-2 text-[11px] font-mono text-muted-foreground/30 bg-card/15 rounded px-2 py-0.5">
                    {detail}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
