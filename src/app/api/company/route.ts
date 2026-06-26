import { NextRequest } from "next/server";
import { getCompanyProfile } from "@/services/company-profile";

export async function GET(request: NextRequest) {
  const ticker = request.nextUrl.searchParams.get("ticker");

  if (!ticker) {
    return Response.json({ error: "Missing ticker parameter" }, { status: 400 });
  }

  try {
    const profile = await getCompanyProfile(ticker);
    return Response.json(profile);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to fetch company profile";
    return Response.json({ error: message }, { status: 500 });
  }
}
