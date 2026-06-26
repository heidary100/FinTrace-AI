import { Bot, FileText, TrendingUp, GraduationCap } from "lucide-react";

const PILLARS = [
  {
    icon: Bot,
    title: "What the System Does",
    body: "FinanceAgent is an autonomous AI system that retrieves 10-K and 10-Q filings from the SEC EDGAR database, extracts financial statements and risk factors, computes key ratios and growth metrics, and synthesizes structured investment reports — all without human intervention.",
  },
  {
    icon: FileText,
    title: "How It Differs From Chatbots",
    body: "Unlike a chatbot that answers questions conversationally, FinanceAgent plans an analysis workflow, selects and invokes the right tools in sequence, validates its outputs against source data, and produces evidence-backed conclusions. Every claim cites its SEC filing source.",
  },
  {
    icon: TrendingUp,
    title: "What It Produces",
    body: "Structured reports covering revenue analysis, profitability, liquidity, debt, growth, and risk factors — each with supporting evidence, calculations, and confidence scores derived from the quality of available data, not from assumptions.",
  },
  {
    icon: GraduationCap,
    title: "Intended Use",
    body: "Designed for academic and research purposes: studying autonomous agent architectures, evaluating tool-based reasoning on financial documents, and benchmarking AI-generated investment analysis against professional analyst reports.",
  },
];

export function ExplanationSection() {
  return (
    <section className="px-6 py-20 border-t border-border/30">
      <div className="max-w-5xl mx-auto">
        <div className="text-center mb-16">
          <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
            System Overview
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-3">
            Not a Chatbot. A Financial Analysis Engine.
          </h2>
          <p className="text-base text-muted-foreground mt-4 max-w-2xl mx-auto leading-relaxed">
            FinanceAgent combines SEC filing retrieval, structured data extraction,
            and autonomous tool orchestration to produce research-grade financial analysis.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {PILLARS.map(({ icon: Icon, title, body }) => (
            <div
              key={title}
              className="group relative rounded-2xl border border-border/40 bg-card/30 p-6 backdrop-blur-sm transition-all hover:border-border/70 hover:bg-card/50"
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="flex size-9 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 transition-all group-hover:bg-primary/15 group-hover:ring-primary/30">
                  <Icon className="size-4 text-primary" />
                </div>
                <h3 className="font-serif text-lg font-semibold">{title}</h3>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                {body}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
