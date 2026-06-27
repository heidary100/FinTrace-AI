import {
  GraduationCap,
  GitBranch,
  Database,
  Shield,
  Lightbulb,
} from "lucide-react";

const SECTIONS = [
  {
    number: "01",
    icon: GraduationCap,
    title: "Research Context",
    body: [
      "FinTrace AI is a research prototype developed by [University] AI Lab investigating autonomous financial analysis systems. The project explores how large language models can be combined with structured data retrieval and quantitative computation to produce transparent, reproducible financial research.",
      "Unlike conversational AI systems that generate text from parametric knowledge, FinTrace AI operates as a deterministic pipeline: it retrieves data from authoritative sources (SEC EDGAR), computes metrics using defined formulas, and structures outputs in a format where every claim is accompanied by its source evidence.",
    ],
  },
  {
    number: "02",
    icon: GitBranch,
    title: "Pipeline Architecture",
    body: [
      "The analysis pipeline follows eight sequential stages, each producing structured data consumed by the next:",
      "1. Company Identification — Resolves a ticker symbol to its SEC Central Index Key (CIK) via the official SEC company_tickers.json mapping.",
      "2. SEC Filing Retrieval — Fetches company facts from the SEC EDGAR XBRL API (data.sec.gov/api/xbrl/companyfacts) with required User-Agent headers.",
      "3. XBRL Extraction — Parses the us-gaap taxonomy tree, locating each financial concept using multiple equivalent GAAP tags with fallback ordering.",
      "4. Financial Normalization — Filters annual filings, sorts by fiscal year, deduplicates overlapping periods, and computes derived values (e.g. Equity = Assets − Liabilities).",
      "5. Ratio Computation — Calculates six standard financial ratios from the normalized numeric arrays using defined formulas.",
      "6. Trend Analysis — Computes year-over-year growth rates, compound annual growth rates, and detects anomalies (revenue decline, margin compression, rising leverage, negative cash flow).",
      "7. Evidence Generation — Builds structured evidence linking each metric to its SEC source including XBRL concept name, fiscal period, raw value, and calculation methodology.",
      "8. Report Synthesis — An LLM synthesizes all metrics, trends, risk signals, and evidence into a structured report where every conclusion references its supporting citation.",
    ],
  },
  {
    number: "03",
    icon: Database,
    title: "Data Sources & Reliability",
    body: [
      "All financial data is retrieved from the SEC EDGAR system via two endpoints: the Company Facts API (data.sec.gov/api/xbrl/companyfacts) for structured XBRL data, and the Submissions API (data.sec.gov/submissions) for filing metadata.",
      "Each financial concept is located using a prioritized list of equivalent XBRL tags (e.g. for Revenue: Revenues, RevenueFromContractWithCustomerExcludingAssessedTax, SalesRevenueNet). This multi-tag fallback strategy ensures maximum data coverage across different reporting conventions.",
      "When annual data is unavailable for a given metric, the system falls back to quarterly filings and selects the most recent quarter per fiscal year. If equity is not directly reported, it is computed as Total Assets minus Total Liabilities.",
      "A 10-minute in-memory TTL cache prevents redundant API calls and respects SEC rate limits. All requests include a descriptive User-Agent header as required by SEC EDGAR accessibility guidelines.",
    ],
  },
  {
    number: "04",
    icon: Shield,
    title: "Transparency & Reproducibility",
    body: [
      "Every analysis produced by FinTrace AI includes a complete chain of evidence. Each financial figure in the report is linked to its source XBRL concept, the fiscal period it was reported for, and the calculation performed to derive any derived metric.",
      "The system explicitly distinguishes between directly reported values and computed values. When a metric cannot be calculated because the underlying data is unavailable, the report states which SEC field was missing and why, rather than inferring or fabricating values.",
      "Confidence scores are computed from data completeness — the proportion of core financial fields (revenue, net income, assets, liabilities, cash flow) that contain at least one data point. This is an objective, deterministic measure, not a subjective LLM assessment.",
      "All SEC citations include filing type, filing date, accession number, and direct links to the SEC EDGAR system, enabling independent verification of every data point.",
    ],
  },
  {
    number: "05",
    icon: Lightbulb,
    title: "Limitations & Use Cases",
    body: [
      "FinTrace AI is a research prototype and is not intended for investment decision-making. The system does not incorporate qualitative factors, management guidance, industry context, or macroeconomic analysis that a professional equity analyst would consider.",
      "XBRL data quality depends on the reporting practices of each company. Some filers may use non-standard tags, restate prior periods, or report certain metrics only in footnotes not captured by the XBRL taxonomy. The multi-tag fallback strategy mitigates but does not eliminate these issues.",
      "Intended use cases include: academic research on autonomous agent architectures for financial analysis, benchmarking AI-generated financial analysis against professional reports, and educational demonstrations of structured data retrieval and quantitative computation pipelines.",
    ],
  },
];

export function ExplanationSection() {
  return (
    <section className="px-6 py-20 border-t border-border/25">
      <div className="max-w-4xl mx-auto">
        <div className="mb-16">
          <span className="text-label text-muted-foreground/50 tracking-[0.15em]">
            Research Methodology
          </span>
          <h2 className="text-heading mt-3 text-foreground/85">
            How FinTrace AI Works
          </h2>
          <p className="text-body text-muted-foreground/60 mt-4 max-w-2xl leading-relaxed">
            The following sections document the system architecture, data pipeline,
            source reliability, transparency mechanisms, and intended research use cases.
          </p>
        </div>

        <div className="space-y-6">
          {SECTIONS.map(({ number, icon: Icon, title, body }, i) => (
            <div
              key={number}
              className="group relative rounded-2xl border border-border/25 bg-card/15 p-7 hover:bg-card/25 transition-all duration-300 animate-fade-in-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start gap-5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/6 ring-1 ring-primary/12">
                  <Icon className="size-4.5 text-primary/60" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3 mb-3">
                    <span className="font-mono text-[11px] font-semibold text-muted-foreground/30 tabular-nums tracking-wide">
                      {number}
                    </span>
                    <h3 className="text-sm font-semibold text-foreground/80">{title}</h3>
                  </div>
                  <div className="space-y-2.5">
                    {body.map((paragraph, j) => (
                      <p key={j} className="text-[13px] text-muted-foreground/60 leading-relaxed">
                        {paragraph}
                      </p>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
