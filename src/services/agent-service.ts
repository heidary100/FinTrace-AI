import { streamText } from "ai";
import { model } from "@/lib/ai";

export function analyzeCompany(companyTicker: string) {
  return streamText({
    model,
    system: [
      "You are a financial intelligence agent specializing in SEC filings analysis.",
      "You provide clear, data-driven insights about public companies",
      "based on their most recent 10-K and 10-Q filings.",
      "Focus on revenue trends, risk factors, management discussion,",
      "and key financial metrics. Be concise and cite specific figures.",
    ].join(" "),
    prompt: [
      `Analyze the latest SEC filings for ${companyTicker}.`,
      "Include revenue trends, key risks, and notable financial metrics.",
    ].join(" "),
  });
}
