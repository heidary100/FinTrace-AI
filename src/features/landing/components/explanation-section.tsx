import {
  Bot,
  Database,
  FileText,
  GitCompare,
  GraduationCap,
} from "lucide-react";

const SECTIONS = [
  {
    number: "01",
    icon: Bot,
    title: "System Definition",
    body: [
      "FinanceAgent is an autonomous AI agent that performs financial analysis using SEC filings as its primary data source. Given a stock ticker, the agent independently retrieves the latest 10-K or 10-Q filing, extracts relevant sections (financial statements, risk factors, business overview), computes financial ratios and growth metrics, and synthesizes a structured investment report.",
      "The system operates without human intervention between input and output. It plans its own analysis workflow, selects which tools to invoke, executes them in sequence, and validates results against source data before producing final conclusions.",
    ],
  },
  {
    number: "02",
    icon: Database,
    title: "Methodology",
    body: [
      "The agent methodology consists of four stages:",
      "1. SEC Filing Retrieval — Queries the SEC EDGAR database via data.sec.gov APIs to locate the most recent annual (10-K) or quarterly (10-Q) filing for a given ticker. Returns filing metadata including accession number, filing date, and document URLs.",
      "2. Structured Financial Extraction — Downloads the filing HTML document from SEC EDGAR and isolates specific sections: Item 1 (Business Overview), Item 1A (Risk Factors), Item 7 (Management Discussion and Analysis), and Item 8 (Financial Statements). Each section is returned as structured text.",
      "3. Multi-step Agent Planning — A large language model generates a step-by-step analysis plan based on the ticker and available tools. The agent decides which tools to call, in what order, based on the results of previous steps — not a fixed pipeline.",
      "4. Tool-based Computation — Executes analytical tools (financial ratio calculator, growth metrics calculator) with inputs derived from extracted filing data. Results are fed back into the agent context for subsequent reasoning steps.",
    ],
  },
  {
    number: "03",
    icon: FileText,
    title: "Output Guarantees",
    body: [
      "Every report produced by FinanceAgent includes the following structured sections, each with supporting evidence:",
      "Executive Summary — A concise overview of the company financial position based on extracted data.",
      "Financial Ratio Analysis — Profitability (net margin, ROA, ROE), liquidity (current ratio), leverage (debt-to-equity), efficiency (asset turnover), and cash flow ratios, each with source data and calculation shown.",
      "Risk Evaluation — Key risk factors extracted from Item 1A of the 10-K, summarized with source references.",
      "Evidence-based Recommendations — A structured investment recommendation (Strong Buy through Strong Sell) with a confidence score derived from the completeness and quality of available data, not from assumptions.",
      "Where data is insufficient for a conclusion, the system explicitly states which data is missing and why, rather than inferring or fabricating values.",
    ],
  },
  {
    number: "04",
    icon: GitCompare,
    title: "Differentiation",
    body: [
      "Chatbot systems accept natural language queries and generate conversational responses using a language model parametric knowledge. They do not retrieve external data, execute analytical tools, or produce structured outputs with traceable evidence.",
      "FinanceAgent is an autonomous agent that uses tools to retrieve real SEC filing data, computes financial metrics from that data, and produces structured reports where every conclusion cites its source. The agent reasoning is tool-mediated: it does not answer from memory — it retrieves, computes, and reports.",
      "The key architectural distinction: a chatbot generates text from a prompt. FinanceAgent executes a workflow of tool calls, each producing structured data, and synthesizes those results into an evidence-backed report.",
    ],
  },
  {
    number: "05",
    icon: GraduationCap,
    title: "Intended Use Cases",
    body: [
      "FinanceAgent is designed for the following research and educational contexts:",
      "Academic Research — Studying autonomous agent architectures, tool-based reasoning patterns, and multi-step planning on financial documents. The system tool invocation log supports analysis of agent decision-making.",
      "Financial AI Systems Evaluation — Benchmarking AI-generated financial analysis against professional analyst reports. The evidence-backed output format enables direct comparison of conclusions and supporting data.",
      "Grant Proposal Support — Demonstrating feasibility of autonomous financial analysis systems in research grant applications. The system serves as a reference implementation for tool-augmented LLM agents in domain-specific analysis tasks.",
      "Educational Demonstrations — Teaching concepts of autonomous agents, tool orchestration, and evidence-based reasoning in finance and AI courses. The Demo Mode panel visualizes each tool invocation in real time.",
    ],
  },
];

export function ExplanationSection() {
  return (
    <section className="px-6 py-24 border-t border-border/30">
      <div className="max-w-4xl mx-auto">
        <div className="mb-20">
          <span className="text-label">
            System Documentation
          </span>
          <h2 className="text-heading mt-3">
            System Overview
          </h2>
          <p className="text-body text-muted-foreground mt-4 max-w-2xl leading-relaxed">
            The following sections define FinanceAgent architecture, methodology,
            output guarantees, differentiation from conversational systems, and
            intended use cases.
          </p>
        </div>

        <div className="space-y-8">
          {SECTIONS.map(({ number, icon: Icon, title, body }, i) => (
            <div
              key={number}
              className="glass-card glass-card-hover group relative p-8 animate-fade-in-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div className="flex items-start gap-5">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 ring-1 ring-primary/20 transition-all group-hover:bg-primary/15 group-hover:ring-primary/30">
                  <Icon className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3 mb-4">
                    <span className="font-mono text-xs font-semibold text-muted-foreground tabular-nums">
                      {number}
                    </span>
                    <h3 className="text-subheading">{title}</h3>
                  </div>
                  <div className="space-y-3">
                    {body.map((paragraph, j) => (
                      <p key={j} className="text-body text-muted-foreground leading-relaxed">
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
