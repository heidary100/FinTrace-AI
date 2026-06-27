import type { LanguageModelV4 } from "@ai-sdk/provider";

export interface ToolInput {
  [key: string]: unknown;
}

export interface AgentTool<TInput extends ToolInput = ToolInput, TOutput = unknown> {
  name: string;
  description: string;
  inputSchema: Record<string, string>;
  execute(input: TInput): Promise<TOutput>;
}

export interface AgentContext {
  ticker: string;
  startTime: number;
  results: Map<string, unknown>;
  errors: Map<string, string>;
}

export interface Evidence {
  source: string;
  data: string;
  calculation: string;
  /** Filing type: "10-K" | "10-Q" */
  filingType?: string;
  /** Filing date from SEC */
  filingDate?: string;
  /** SEC accession number */
  accessionNumber?: string;
  /** XBRL concept name (e.g. "Revenues", "NetIncomeLoss") */
  concept?: string;
  /** Fiscal period (e.g. "FY2024", "Q2 2024") */
  fiscalPeriod?: string;
  /** Raw numeric value extracted */
  value?: string;
  /** Confidence level 0-1 */
  confidence?: number;
}

export interface Insight {
  conclusion: string;
  evidence: Evidence[];
}

export interface AgentReport {
  company: string;
  ticker: string;
  filingDate: string;

  companySnapshot: string;
  executiveSummary: string;

  businessOverview: Insight;
  revenueAnalysis: Insight;
  profitability: Insight;
  liquidity: Insight;
  debtAnalysis: Insight;
  growth: Insight;

  riskFactors: string[];

  keyRatios: Record<string, { value: string; interpretation: string }>;

  strengths: Insight[];
  weaknesses: Insight[];

  recommendation: {
    verdict: "strong-buy" | "buy" | "hold" | "sell" | "strong-sell";
    rationale: string;
  };

  confidenceScore: {
    score: number;
    reasoning: string;
  };
}

export interface AgentConfig {
  tools: AgentTool[];
  model: LanguageModelV4;
  systemPrompt: string;
}

export class AgentRuntime {
  private tools: Map<string, AgentTool>;
  private model: LanguageModelV4;
  private systemPrompt: string;

  constructor(config: AgentConfig) {
    this.tools = new Map(config.tools.map((t) => [t.name, t]));
    this.model = config.model;
    this.systemPrompt = config.systemPrompt;
  }

  addTool(tool: AgentTool): void {
    this.tools.set(tool.name, tool);
  }

  getTool(name: string): AgentTool | undefined {
    return this.tools.get(name);
  }

  getTools(): AgentTool[] {
    return Array.from(this.tools.values());
  }

  getModel(): LanguageModelV4 {
    return this.model;
  }

  getSystemPrompt(): string {
    return this.systemPrompt;
  }
}
