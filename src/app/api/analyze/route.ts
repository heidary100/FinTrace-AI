import { NextRequest } from "next/server";
import { FinancialAgent } from "@/agents/financial-agent";
import type { AgentEvent } from "@/agents/financial-agent";

const agent = new FinancialAgent();

export const maxDuration = 120;

export async function POST(request: NextRequest) {
  const { ticker } = await request.json();

  if (!ticker || typeof ticker !== "string") {
    return Response.json({ error: "Missing or invalid ticker" }, { status: 400 });
  }

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (
        event: AgentEvent | { type: "report"; report: unknown } | { type: "error"; error: string },
      ) => {
        controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      };

      try {
        const report = await agent.analyze(ticker, {
          onProgress: (event) => send(event),
        });
        send({ type: "report", report });
      } catch (error) {
        const message = error instanceof Error ? error.message : "Analysis failed";
        send({ type: "error", error: message });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
    },
  });
}
