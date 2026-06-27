<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://img.shields.io/badge/FinTrace-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
    <img alt="FinTrace" src="https://img.shields.io/badge/FinTrace-000000?style=for-the-badge&logo=nextdotjs&logoColor=white">
  </picture>
</p>

<h1 align="center">FinTrace</h1>

<p align="center">
  <strong>Evidence-Based Autonomous Financial Analysis</strong>
</p>

<p align="center">
  <a href="#"><img src="https://img.shields.io/badge/status-research--prototype-yellow" alt="Status"></a>
  <a href="#"><img src="https://img.shields.io/badge/license-MIT-blue" alt="License"></a>
  <a href="#"><img src="https://img.shields.io/badge/next.js-16.2-black?logo=next.js" alt="Next.js"></a>
  <a href="#"><img src="https://img.shields.io/badge/typescript-5-blue?logo=typescript" alt="TypeScript"></a>
  <a href="#"><img src="https://img.shields.io/badge/tailwindcss-4-06B6D4?logo=tailwindcss" alt="Tailwind CSS"></a>
  <a href="#"><img src="https://img.shields.io/badge/SEC-EDGAR-1f6feb" alt="SEC EDGAR"></a>
  <a href="#"><img src="https://img.shields.io/badge/XBRL-us--gaap-success" alt="XBRL"></a>
  <a href="#"><img src="https://img.shields.io/badge/license-MIT-green" alt="MIT License"></a>
</p>

<p align="center">
  <em>An open-source research prototype for transparent, reproducible, and evidence-backed financial statement analysis using structured SEC XBRL data and large language model reasoning.</em>
</p>

---

## Vision

Traditional approaches to AI-powered financial analysis fall into two categories, each with fundamental limitations.

**Conversational AI chatbots** generate financial narratives from parametric memory. When asked for a company's revenue or profit margin, these systems produce plausible-sounding text that may reference incorrect figures, fabricated metrics, or non-existent filings. The output cannot be independently verified against source documents because the reasoning chain is internal to the model. This lack of traceability makes such systems unsuitable for research, audit, or investment decision-making.

**Manual equity research**, while grounded in real data, is labour-intensive, difficult to reproduce systematically, and rarely documented in machine-readable form. Two analysts reviewing the same 10-K may reach different conclusions, and the reasoning that connects raw financial statements to investment recommendations is often undocumented.

FinTrace addresses both limitations through a **deterministic, fully observable pipeline** that connects official SEC EDGAR data to structured quantitative analysis to LLM-generated narrative — with every intermediate output inspectable and every final claim traceable to its source.

| Principle | Implementation |
|-----------|---------------|
| **Explainability** | Every computed value is produced by a defined formula from explicitly referenced source data. |
| **Trustworthiness** | All financial data originates from the SEC EDGAR XBRL API — the authoritative source for US public company filings. |
| **Traceability** | Every AI-generated conclusion includes citation objects with SEC accession numbers, XBRL concept tags, filing dates, and direct EDGAR hyperlinks. |
| **Reproducibility** | The same ticker input always produces identical intermediate and output data, given unmodified SEC source data. |

---

## Key Features

| Feature | Description |
|---------|-------------|
| **Autonomous Workflow** | End-to-end pipeline from ticker selection to fully cited research report in under 15 seconds. |
| **SEC EDGAR Integration** | Native `fetch`-based data retrieval from `data.sec.gov` with 10-minute TTL caching. No third-party API dependencies. |
| **XBRL Financial Extraction** | Multi-concept fallback parser covering 54 GAAP tag patterns across 11 financial dimensions. |
| **Financial Ratio Computation** | Six standardized ratios: Net Profit Margin, ROA, ROE, Debt-to-Equity, Asset Turnover, OCF Ratio. |
| **Trend & Risk Analysis** | YoY growth, CAGR, and rule-based anomaly detection across 5 diagnostic dimensions. |
| **Evidence-Backed AI Insights** | LLM-generated report sections with mandatory SEC evidence citations on every factual claim. |
| **SEC Citation Links** | Auto-generated hyperlinks to `sec.gov/Archives/edgar/data/` for every cited filing. |
| **Analysis Provenance** | Full 10-stage pipeline visualization with per-stage duration, inputs, and outputs. |
| **Confidence Assessment** | Six-dimensional scoring with data-completeness heuristics and per-concept missing-field reporting. |
| **Research Metrics Dashboard** | 9-metric system evaluation panel tracking filings, concepts, facts, ratios, citations, and timing. |
| **Modern Interface** | Next.js 16, Tailwind CSS v4, dark-mode default, glassmorphism design system, projector-optimized typography. |

---

## System Architecture

```mermaid
flowchart TD
    User([User]) --> FE["Next.js Frontend<br/><small>App Router · Server Components</small>"]
    FE --> API["/api/analyze<br/><small>POST · NDJSON Streaming</small>"]
    API --> Agent["Financial Agent<br/><small>4-Phase Deterministic Pipeline</small>"]
    
    subgraph Pipeline [Analysis Pipeline]
        P1["Phase 1<br/><small>Fetch XBRL Data</small>"] --> P2["Phase 2<br/><small>Compute Ratios</small>"]
        P2 --> P3["Phase 3<br/><small>Analyze Trends</small>"]
        P3 --> P4["Phase 4<br/><small>LLM Synthesis</small>"]
    end
    
    Agent --> Pipeline
    
    P1 --> SEC["SEC EDGAR API<br/><small>data.sec.gov</small>"]
    SEC --> Cache["In-Memory Cache<br/><small>10-min TTL</small>"]
    
    P2 --> Ratios["Ratio Engine<br/><small>6 Financial Ratios</small>"]
    P3 --> Trends["Trend Analysis<br/><small>YoY · CAGR · Anomalies</small>"]
    P4 --> LLM["Large Language Model<br/><small>Temperature 0.3</small>"]
    LLM --> Report["Structured Report<br/><small>15 JSON Sections</small>"]
    
    Report --> FE
    FE --> UI["Interactive Workspace<br/><small>5-Tab Analysis Interface</small>"]
    
    subgraph Tabs [Workspace Tabs]
        T1["Overview<br/><small>Timeline · Metrics</small>"]
        T2["Analysis<br/><small>Brief · Health</small>"]
        T3["Evidence<br/><small>Explorer · Citations</small>"]
        T4["Methodology<br/><small>Pipeline · Provenance</small>"]
        T5["Metrics<br/><small>Confidence · Notes</small>"]
    end
    
    UI --> Tabs
    
    style SEC fill:#1a1a2e,stroke:#4361ee,color:#fff
    style Cache fill:#1a1a2e,stroke:#4361ee,color:#fff
    style LLM fill:#1a1a2e,stroke:#7209b7,color:#fff
    style Agent fill:#16213e,stroke:#0f3460,color:#fff
```

---

## Analysis Pipeline

### 1. Company Selection

The user selects a publicly traded company from a curated list of 17 companies spanning three tiers: technology (7), financial services (5), and diversified industrials (5). Each ticker symbol is resolved to its SEC Central Index Key (CIK) via the official `company_tickers.json` mapping file maintained by the SEC.

**Input:** Ticker symbol (e.g., `AAPL`, `MSFT`, `NVDA`)

**Output:** 10-digit padded CIK, entity name

---

### 2. SEC Filing Retrieval

The system fetches structured company facts from the SEC EDGAR XBRL Company Facts API (`data.sec.gov/api/xbrl/companyfacts/CIK{N}.json`). All requests include a `User-Agent` header as required by SEC terms of service. Response data is cached in memory with a 10-minute time-to-live to respect rate limits.

**Input:** Padded CIK

**Output:** Raw JSON response containing the complete us-gaap taxonomy fact table

---

### 3. Financial Extraction

The us-gaap XBRL taxonomy is traversed to locate financial concepts relevant to the analysis. For each of the 11 tracked financial dimensions, up to 22 equivalent GAAP tags are searched in order of specificity and prevalence. This multi-tag fallback strategy accounts for heterogeneous reporting practices across companies and industries.

**Input:** Raw JSON fact table

**Output:** Time-series arrays of fact values for Revenue, Net Income, Assets, Liabilities, Operating Cash Flow, Gross Profit, Operating Income, Equity, Investing Cash Flow, and Financing Cash Flow.

| Dimension | Tags Attempted |
|-----------|---------------|
| Revenue | `Revenues`, `SalesRevenueNet`, `RevenueFromContractWithCustomer`, `TotalRevenues`, `OperatingRevenue`, ... (11 tags) |
| Net Income | `NetIncomeLoss`, `ProfitLoss`, `NetIncomeAvailableToCommonStockholders`, `NetIncomeFromContinuingOperations`, ... (6 tags) |
| Operating Cash Flow | `NetCashProvidedByOperatingActivities`, `NetCashFromOperatingActivities`, `NetCashProvidedByUsedInOperatingActivities`, ... (5 tags) |

---

### 4. Data Normalization

Raw fact arrays are filtered to annual (FY) filings only, sorted chronologically, and deduplicated. When direct equity concepts are unavailable — common for financial services firms — equity is computed via the accounting identity (`Assets − Liabilities = Equity`).

**Input:** Raw fact arrays with mixed quarterly/annual data

**Output:** Clean annual arrays sorted by fiscal year, with imputed equity where required

---

### 5. Ratio Computation

Six standardized financial ratios are computed from the latest available annual period:

| Ratio | Formula | Dimension |
|-------|---------|-----------|
| Net Profit Margin | `Net Income / Revenue` | Profitability |
| Return on Assets (ROA) | `Net Income / Total Assets` | Efficiency |
| Return on Equity (ROE) | `Net Income / Equity` | Shareholder Returns |
| Debt-to-Equity (D/E) | `Total Liabilities / Equity` | Leverage |
| Asset Turnover | `Revenue / Total Assets` | Operational Efficiency |
| Operating Cash Flow Ratio | `Operating Cash Flow / Total Liabilities` | Liquidity |

**Input:** Normalized financial arrays

**Output:** Object with 6 computed ratio values and their interpretations

---

### 6. Trend Analysis

Year-over-year (YoY) growth rates are computed for each consecutive period pair across Revenue, Net Income, and Total Assets. Compound annual growth rates (CAGR) are calculated over the full reporting window using the geometric mean formula `(end/start)^(1/N) − 1`.

**Input:** Multi-year financial arrays

**Output:** YoY growth arrays, CAGR values, risk signal classifications

---

### 7. Risk Assessment

Rule-based anomaly detection identifies potential risk signals across five dimensions:

| Signal | Detection Rule | Severity Levels |
|--------|---------------|-----------------|
| Revenue Decline | YoY growth < -5% | Medium (< -5%), High (< -15%) |
| Margin Compression | Net margin drop > 3pp | Medium (> 3pp), High (> 10pp) |
| Rising Leverage | D/E increase > 30%, D/E > 100% | Medium (> 100%), High (> 300%) |
| Negative Operating Cash Flow | Cash flow < 0 in any period | High |
| Asset Efficiency Decline | Asset growth > revenue growth + 10% | Medium |

**Input:** YoY growth arrays, computed ratios

**Output:** Classified anomaly signals with severity, message, and triggering values

---

### 8. AI Synthesis

All computed data — financial arrays, ratios, growth metrics, risk signals, and data availability notes — are assembled into a structured prompt. A large language model (temperature 0.3) generates 15 JSON-format report sections. The system prompt constrains the model to act as a CFA charterholder and senior equity research analyst, requiring every factual claim to include SEC citation fields.

**Input:** Structured prompt with all computed quantitative data

**Output:** 15 NDJSON-streamed sections: `companySnapshot`, `executiveSummary`, `businessOverview`, `revenueAnalysis`, `profitability`, `liquidity`, `debtAnalysis`, `growth`, `riskFactors`, `keyRatios`, `strengths`, `weaknesses`, `recommendation`, `confidenceScore`, `done`

---

### 9. Evidence Generation

Each report section's evidence array is validated against the source data. A deterministic confidence score overrides the LLM's self-assessment based on the proportion of core financial fields (revenue, net income, assets, liabilities, cash flow) that contain at least one valid data point. Every evidence object includes the fields required to generate direct SEC EDGAR hyperlinks.

**Output:** Completed `AgentReport` with 15 sections, verified evidence, and data-driven confidence score

---

## Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend** | [Next.js 16](https://nextjs.org) (App Router) | Server-rendered React framework with streaming support |
| **Language** | [TypeScript 5](https://www.typescriptlang.org) (strict mode) | End-to-end type safety |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com) + [shadcn/ui](https://ui.shadcn.com) | Utility-first styling with base-nova design system |
| **UI Animations** | [Lucide React](https://lucide.dev) icons + CSS keyframes | Semantic iconography and hardware-accelerated transitions |
| **AI SDK** | [Vercel AI SDK](https://sdk.vercel.ai) (`ai`) | Streaming LLM integration with tool calling support |
| **LLM Provider** | OpenAI-compatible API (configurable via env vars) | Model-agnostic inference |
| **Data Source** | [SEC EDGAR XBRL API](https://www.sec.gov/edgar/sec-api-documentation) | Official SEC structured data endpoint |
| **Ticker Mapping** | `company_tickers.json` | Official SEC ticker-to-CIK index |
| **HTTP** | Native `fetch` | Zero external HTTP dependencies |
| **Caching** | In-memory `Map` with TTL | 10-minute cache for SEC responses |
| **Containerization** | Docker (multi-stage) | Production-ready deployment |
| **Deployment** | Vercel | Zero-configuration serverless hosting |

---

## Project Structure

```
src/
├── agents/                      # AI agent framework and implementation
│   ├── framework.ts             # AgentReport, Evidence, Insight types
│   ├── financial-agent.ts       # 4-phase deterministic pipeline agent
│   └── index.ts                 # Public exports
│
├── app/                         # Next.js App Router
│   ├── api/
│   │   ├── analyze/route.ts     # POST /api/analyze — NDJSON streaming
│   │   └── company/route.ts     # GET /api/company — profile endpoint
│   ├── globals.css              # Theme tokens, typography, keyframes
│   ├── layout.tsx               # Root layout with fonts and providers
│   └── page.tsx                 # Landing page composition
│
├── components/
│   └── ui/                      # Reusable UI components
│       ├── accordion.tsx        # Collapsible section component
│       ├── analysis-provenance.tsx  # 10-stage pipeline visualization
│       ├── badge.tsx            # Status badge with CVA variants
│       ├── confidence-assessment.tsx # 6-dimension confidence scoring
│       ├── dialog.tsx           # @base-ui/react Dialog wrapper
│       ├── evidence-backed-insight.tsx # Insight card with evidence panel
│       ├── evidence-drawer.tsx  # Slide-in SEC evidence drawer
│       ├── evidence-explorer.tsx # Full evidence explorer with search
│       ├── execution-timeline.tsx   # Mission-style processing timeline
│       ├── executive-brief.tsx  # 9-metric executive summary grid
│       ├── financial-health-summary.tsx # 5-dimension health assessment
│       ├── financial-insight-card.tsx  # Reusable insight stat card
│       ├── financial-intelligence-workspace.tsx # 5-tab analysis UI
│       ├── methodology-panel.tsx # 8-stage methodology reference
│       ├── research-metrics.tsx # System performance metrics dashboard
│       └── tabs.tsx             # Tabs with Root, List, Trigger, Content
│
├── features/
│   ├── company-profile/         # Company metadata display
│   ├── landing/
│   │   └── components/          # Landing page sections
│   │       ├── company-card.tsx  # Interactive company button
│   │       ├── landing-hero.tsx  # Hero with gradient background
│   │       ├── hero-section.tsx  # Company selection + modal
│   │       ├── how-it-works.tsx  # 4-stage pipeline explanation
│   │       ├── problem-statement.tsx # Research motivation
│   │       ├── research-contributions.tsx # Methodological innovations
│   │       └── tech-pipeline.tsx # 5-stage system architecture
│   ├── layout/                  # Header and footer
│   └── report-viewer/           # Full report display
│
├── lib/
│   ├── ai.ts                    # AI model initialization from env
│   ├── cache.ts                 # Generic TTL cache utility
│   └── utils.ts                 # cn() classname merge utility
│
├── services/
│   ├── company-profile.ts       # Company metadata service
│   ├── sec-edgar.service.ts     # SEC EDGAR API client
│   ├── sec-financials.service.ts # XBRL extraction and normalization
│   └── sec-mapping.service.ts   # Ticker-to-CIK resolution
│
├── tools/
│   ├── ai-tools.ts              # Agent tool definitions
│   ├── calculate-growth-metrics.ts  # YoY and CAGR computation
│   ├── financial-ratios.ts      # Ratio calculator
│   └── index.ts                 # Tool registry
│
└── types/
    ├── agent-activity.ts        # ActivityStep and pipeline types
    ├── index.ts                 # Company type and company list
    └── sec.ts                   # SEC API type definitions
```

---

## Example Screenshots

### Landing Page

```
[ Screenshot: Landing page with hero section, pipeline explanation,
  company selection grid, and research contributions ]
```

### Analysis Workspace

```
[ Screenshot: Tabbed workspace showing Executive Brief with
  9 metric cards, Financial Health ratings, and Mission Timeline ]
```

### Evidence Explorer

```
[ Screenshot: Evidence tab with section-grouped expandable cards,
  SEC citation links, filing metadata, and confidence badges ]
```

### Research Metrics

```
[ Screenshot: System performance dashboard showing 9 metric cards
  in 3×3 grid: Filings, Concepts, XBRL Tags, Facts, Ratios,
  Citations, Workflow Steps, Duration, Confidence ]
```

### Methodology

```
[ Screenshot: Methodology page with 8 academic-style sections
  containing Purpose, Inputs, Outputs, and Rationale fields ]
```

---

## Example Output

### Executive Summary

> Apple Inc. (AAPL) demonstrates strong financial health with a net profit margin of 25.3% for FY2024, reflecting efficient cost management and premium pricing power. Revenue reached $391.0 billion, representing a 3.2% YoY increase driven by services segment growth. The company maintains a conservative leverage profile with a debt-to-equity ratio of 147.2%, and operating cash flow of $110.0 billion provides substantial liquidity coverage.

### SEC Citation Example

Each financial figure in the report is linked to its source:

| Field | Value |
|-------|-------|
| **Filing Type** | 10-K |
| **Filing Date** | 2024-02-15 |
| **XBRL Concept** | `Revenues` |
| **Fiscal Period** | FY2024 |
| **Raw Value** | $391,000,000,000 |
| **Accession Number** | 0000320193-24-000012 |
| **SEC Link** | [View Filing](https://www.sec.gov/Archives/edgar/data/320193/000032019324000012/000032019324000012-index.html) |

### Key Ratios

```
Net Profit Margin:     25.3%   (Strong)
Return on Assets:      28.1%   (Strong)
Return on Equity:      62.4%   (Strong)
Debt-to-Equity:       147.2%   (Moderate)
Asset Turnover:         1.11   (Moderate)
OCF Ratio:             36.4%   (Strong)
```

### Anomaly Signals

```
None detected across all 5 diagnostic dimensions.
```

---

## Design Principles

### Transparency

Every stage of the analysis pipeline is inspectable. The intermediate state at each stage boundary — raw SEC JSON, extracted arrays, normalized periods, computed ratios, growth rates, risk signals, and LLM prompt — can be independently examined. No data transformations are hidden or opaque.

### Evidence-First Reasoning

No financial claim appears in the final report without a corresponding citation object. The LLM is instructed to never produce a conclusion without supporting evidence. If a specific SEC field is unavailable, the evidence object explicitly states which concepts were searched and not found.

### Deterministic Calculations

All quantitative computations — ratio formulas, YoY growth, CAGR, anomaly detection — are implemented as pure functions with no stochastic components. Given identical SEC source data, the pipeline produces identical results on every execution. No machine learning models are used for data extraction or metric computation.

### Human-Readable Outputs

Report sections are written in professional equity research language. Figures include fiscal period references and human-readable formatting (e.g., "$391B" rather than raw integers). The interface is designed for readability on projection systems during live demonstrations.

### Research Reproducibility

The complete system is documented to the standard expected of academic software research. All data sources are public, all formulas are explicitly defined, and the reasoning chain is fully transparent. The MIT license permits reuse, modification, and extension for research purposes.

---

## Future Research Directions

| Direction | Description |
|-----------|-------------|
| **Multi-Agent Systems** | Introduce specialised sub-agents for different analytical dimensions (e.g., a dedicated risk agent, a sector-context agent) that collaborate on report generation. |
| **Financial Benchmarking** | Build a standardised evaluation suite comparing FinTrace outputs against analyst consensus, historical filings, and known financial events. |
| **Portfolio Analysis** | Extend the single-company pipeline to multi-company comparative analysis with peer-group ratios and sector-relative positioning. |
| **News Integration** | Incorporate structured news and event data (e.g., earnings call transcripts, M&A announcements) as additional evidence sources. |
| **Retrieval-Augmented Generation** | Add a RAG layer over SEC filing text (Items 1-9 of 10-K) to incorporate qualitative management discussion alongside structured XBRL data. |
| **Explainable AI Metrics** | Develop quantitative metrics for evaluating LLM-generated financial analysis quality, including citation accuracy, numerical consistency, and reasoning coherence. |
| **Agent Evaluation Framework** | Create a benchmark for autonomous financial analysis agents with standardised test cases, expected outputs, and scoring rubrics. |
| **Academic Collaboration** | Establish partnerships with accounting and finance research groups to validate methodology and explore applications in audit, compliance, and financial reporting. |

---

## Local Development

### Prerequisites

- Node.js 22.18.0 or later
- npm, yarn, pnpm, or bun
- An OpenAI-compatible API key

### Installation

```bash
git clone https://github.com/your-org/fintrace.git
cd fintrace
npm install
```

### Environment Variables

Create a `.env.local` file in the project root:

```env
# Required: AI model configuration
AI_API_KEY=your-api-key-here
AI_API_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o

# Optional: Debug SEC API responses
# DEBUG_SEC=true
```

### Running Locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. Select a company from the grid to initiate an analysis.

### Running with Docker

```bash
# Build the image
docker build -t fintrace .

# Run the container
docker run -p 3000:3000 \
  -e AI_API_KEY=your-key \
  -e AI_API_BASE_URL=https://api.openai.com/v1 \
  -e AI_MODEL=gpt-4o \
  fintrace
```

### Deploying to Vercel

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --env AI_API_KEY=your-key \
  --env AI_API_BASE_URL=https://api.openai.com/v1 \
  --env AI_MODEL=gpt-4o
```

---

## Limitations

### Public SEC Data Only

FinTrace exclusively uses publicly available SEC EDGAR data. It does not incorporate:
- Proprietary financial databases (Bloomberg, FactSet, S&P Capital IQ)
- Non-public company information
- Real-time market data
- Analyst estimates or consensus forecasts

### Not Investment Advice

This system is a research prototype for academic investigation into autonomous financial analysis. It does not constitute investment advice, financial recommendations, or solicitation to buy or sell securities. All outputs should be independently verified.

### Experimental Prototype

As an active research project, FinTrace may exhibit:
- Incomplete coverage for non-standard XBRL reporting practices
- Sensitivity to changes in SEC API availability and response format
- Latency variations depending on LLM provider response times
- Edge cases in multi-tag concept resolution

### Research Software

This software is provided under the MIT license with no warranty of fitness for any particular purpose. It is intended for research, educational, and experimental use only.

---

## Contributing

Contributions are welcome from researchers, engineers, and domain experts. We particularly value contributions in the following areas:

- **Financial methodology** — extending ratio coverage, valuation models, or industry-specific analytics
- **Data extraction** — improving XBRL tag coverage, handling edge cases, or supporting additional filing types (10-Q, 8-K)
- **LLM prompting** — improving system prompts, reducing hallucination, or adding structured output formats
- **UI/UX** — enhancing the analysis workspace, improving data visualisation, or adding accessibility features
- **Testing** — building a comprehensive test suite with mocked SEC data
- **Documentation** — improving README, adding API documentation, or writing tutorials

### Guidelines

1. Open an issue to discuss significant changes before implementing
2. Maintain strict TypeScript types — no `any` or unsafe casts
3. Preserve the deterministic pipeline architecture — no stochastic elements in data processing
4. Include evidence objects with all required SEC citation fields in LLM output
5. Run `npm run build` before submitting to verify type checking and compilation

---

## Roadmap

### Near-Term (Q3 2026)

- [ ] Comprehensive test suite with mocked SEC data
- [ ] Additional filing type support (10-Q, 8-K)
- [ ] Export functionality (PDF, CSV, JSON)
- [ ] Performance optimisation for sub-5-second analyses
- [ ] Enhanced error recovery for partial data scenarios

### Medium-Term (Q4 2026)

- [ ] Multi-company comparative analysis
- [ ] Sector-level benchmarking
- [ ] Historical trend visualisation
- [ ] Custom company list management
- [ ] API rate limit monitoring and adaptive pacing

### Long-Term (2027)

- [ ] Multi-agent collaborative analysis system
- [ ] Financial event detection and alerting
- [ ] Academic collaboration framework with standardised evaluation
- [ ] Real-time filing monitoring
- [ ] Integration with quantitative research workflows

---

## License

This project is licensed under the MIT License. See [LICENSE](LICENSE) for details.

```
MIT License

Copyright (c) 2026 [University] AI Lab

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files...
```

---

## Citation

If you use FinTrace in your research, please cite:

```bibtex
@software{fintrace2026,
  title        = {FinTrace: Evidence-Based Autonomous Financial Analysis},
  author       = {[Author Names]},
  year         = {2026},
  publisher    = {GitHub},
  journal      = {GitHub repository},
  howpublished = {\url{https://github.com/your-org/fintrace}},
  description  = {An open-source research prototype for transparent, reproducible financial
                  statement analysis using SEC XBRL data and large language model reasoning.}
}
```

---

## Acknowledgements

- **[SEC EDGAR](https://www.sec.gov/edgar)** — The U.S. Securities and Exchange Commission's Electronic Data Gathering, Analysis, and Retrieval system, which provides free public access to corporate financial data. This project would not exist without the SEC's commitment to open data and the XBRL standardisation initiative.

- **[Next.js](https://nextjs.org)** and the Vercel team — For the React framework that powers the frontend, with particular appreciation for the App Router streaming architecture that enables progressive report rendering.

- **[Tailwind CSS](https://tailwindcss.com)** — For the utility-first CSS framework that enables rapid, consistent UI development.

- **[shadcn/ui](https://ui.shadcn.com)** — For the component design patterns and base-nova style that informed the visual design language.

- **[Vercel AI SDK](https://sdk.vercel.ai)** — For the streaming text generation primitives that power the LLM integration.

- **[Lucide](https://lucide.dev)** — For the open-source icon library used throughout the interface.

- **OpenAI-compatible model providers** — For the inference APIs that enable the LLM synthesis stage.

- **The XBRL International Standards** — For the standardised taxonomy that makes structured financial data accessible to computational analysis.

---

<p align="center">
  <sub>
    Built for research. Not financial advice. Always verify independently.
    <br>
    <a href="#">Documentation</a> · <a href="#">Issues</a> · <a href="#">Discussions</a>
  </sub>
</p>
