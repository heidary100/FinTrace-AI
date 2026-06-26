import { NextRequest } from "next/server";
import { analyzeCompany } from "@/services/agent-service";

export async function POST(request: NextRequest) {
  const { ticker } = await request.json();

  if (!ticker || typeof ticker !== "string") {
    return Response.json({ error: "Missing or invalid ticker" }, { status: 400 });
  }

  try {
    const result = analyzeCompany(ticker);
    return result.toTextStreamResponse();
  } catch (error) {
    const message = error instanceof Error ? error.message : "Analysis failed";
    return Response.json({ error: message }, { status: 500 });
  }
}
