import { AlertTriangle, Search, FileQuestion, Lightbulb } from "lucide-react";

const PROBLEMS = [
  {
    icon: AlertTriangle,
    title: "LLMs Hallucinate Financial Data",
    description:
      "Large language models generate plausible but factually incorrect financial figures when queried from parametric memory. Without structured retrieval, AI-generated financial analysis cannot be trusted for research or decision-making.",
  },
  {
    icon: Search,
    title: "Manual Analysis Is Not Reproducible",
    description:
      "Equity research produced by human analysts is difficult to reproduce or audit systematically. Different analysts may reach different conclusions from the same data, and the reasoning chain is rarely documented in a machine-readable format.",
  },
  {
    icon: FileQuestion,
    title: "SEC Filings Are Dense and Heterogeneous",
    description:
      "Annual 10-K filings average over 50,000 words with unstructured narrative sections, inconsistent formatting, and financial data dispersed across tables, footnotes, and management commentary. Extracting structured information requires significant domain expertise.",
  },
  {
    icon: Lightbulb,
    title: "No Standard Bridge Between Raw Data and Analysis",
    description:
      "There is no widely adopted framework that connects raw SEC XBRL data to computed financial metrics to natural language analysis in a fully transparent, auditable pipeline. Existing tools require manual data entry or rely on opaque proprietary models.",
  },
];

export function ProblemStatement() {
  return (
    <section className="px-6 py-24 border-t border-border/20">
      <div className="max-w-5xl mx-auto">
        <div className="max-w-2xl mb-16">
          <span className="text-[11px] font-mono font-semibold tracking-[0.15em] text-muted-foreground/40 uppercase">
            /01
          </span>
          <h2 className="text-2xl sm:text-3xl font-serif font-semibold tracking-tight text-foreground/85 mt-3">
            Limitations of Existing Approaches
          </h2>
          <p className="text-sm text-muted-foreground/60 mt-4 leading-relaxed">
            Current methods for AI-powered financial analysis suffer from fundamental
            limitations that undermine their reliability, reproducibility, and research value.
            FinTrace AI addresses each of these challenges through its architecture.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {PROBLEMS.map(({ icon: Icon, title, description }) => (
            <div
              key={title}
              className="group rounded-2xl border border-border/20 bg-card/10 p-6 hover:bg-card/20 transition-all duration-300"
            >
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/6 ring-1 ring-primary/10 mb-4">
                <Icon className="size-4.5 text-primary/50" />
              </div>
              <h3 className="text-sm font-semibold text-foreground/80 mb-2">{title}</h3>
              <p className="text-[13px] text-muted-foreground/55 leading-relaxed">{description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
