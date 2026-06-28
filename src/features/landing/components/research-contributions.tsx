import { GitBranch, Shield, Gauge, BookOpen } from "lucide-react";

const CONTRIBUTIONS = [
  {
    icon: GitBranch,
    title: "Deterministic Financial Pipeline",
    description:
      "Unlike conversational AI systems that generate text from parametric knowledge, FinTrace AI executes a fully deterministic pipeline of retrieval, extraction, computation, and synthesis. Every output is reproducible given the same ticker input.",
    citation: "Full pipeline traceability",
  },
  {
    icon: Shield,
    title: "Verifiable Source Citation",
    description:
      "Every financial figure in every report links to its source SEC XBRL concept, fiscal period, and filing metadata. Citations include direct references to the SEC EDGAR system, enabling independent verification of all data points.",
    citation: "Transparent methodology",
  },
  {
    icon: Gauge,
    title: "Objective Confidence Scoring",
    description:
      "Confidence scores are computed deterministically from data completeness — the proportion of core financial fields successfully extracted from SEC XBRL. This replaces subjective assessment with a measurable, reproducible quality metric derived from regulatory data availability.",
    citation: "Data-driven confidence assessment",
  },
  {
    icon: BookOpen,
    title: "Open Research Framework",
    description:
      "The complete system architecture, pipeline design, and methodology are documented for academic scrutiny. All data sources are public (SEC EDGAR), all computations use defined formulas, and the reasoning chain is fully transparent.",
    citation: "Reproducible research",
  },
];

export function ResearchContributions() {
  return (
    <section className="px-4 sm:px-6 py-20 sm:py-28 border-t border-border/20">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl mb-16">
          <span className="text-[11px] font-mono font-semibold tracking-[0.15em] text-muted-foreground/40 uppercase">
            /03
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-foreground/85 mt-3">
            Research Contributions
          </h2>
          <p className="text-sm text-muted-foreground/60 mt-4 leading-relaxed">
            FinTrace introduces several methodological contributions to the field of
            autonomous financial analysis, each addressing specific limitations of existing
            approaches to computational financial research.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
          {CONTRIBUTIONS.map(({ icon: Icon, title, description, citation }) => (
            <div
              key={title}
              className="rounded-2xl border border-border/20 bg-card/10 p-5 sm:p-7 hover:bg-card/18 transition-all duration-300"
            >
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/6 ring-1 ring-primary/10 mb-4">
                <Icon className="size-4.5 text-primary/50" />
              </div>
              <h3 className="text-sm font-semibold text-foreground/80 mb-2.5">{title}</h3>
              <p className="text-[13px] text-muted-foreground/55 leading-relaxed mb-3">
                {description}
              </p>
              <span className="text-[11px] font-mono text-muted-foreground/30 italic">
                {citation}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
