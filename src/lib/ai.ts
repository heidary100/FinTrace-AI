import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

const provider = createOpenAICompatible({
  name: "finance-agent",
  baseURL: process.env.AI_API_BASE_URL ?? "https://opencode.ai/zen/go/v1",
  apiKey: process.env.AI_API_KEY,
});

export const model = provider.chatModel(
  process.env.AI_MODEL ?? "deepseek-v4-pro",
);
