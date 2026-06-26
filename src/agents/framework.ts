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

export interface AgentReport {
  company: string;
  summary: string;
  strengths: string[];
  weaknesses: string[];
  financialHealth: "strong" | "moderate" | "weak" | "unknown";
  risks: string[];
  recommendation: "buy" | "hold" | "sell" | "neutral" | "unknown";
  confidence: number;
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
