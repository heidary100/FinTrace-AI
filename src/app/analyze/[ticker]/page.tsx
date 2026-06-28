import { Suspense } from "react";
import AnalysisClient from "./analysis-client";

function LoadingFallback() {
  return (
    <div className="flex flex-col items-center justify-center h-screen bg-[#0a0a0f]">
      <div className="size-8 animate-spin rounded-full border-2 border-primary/20 border-t-primary/60 mx-auto mb-4" />
      <p className="text-sm text-muted-foreground/50">Loading analysis workspace...</p>
    </div>
  );
}

export default async function AnalyzePage({ params }: { params: Promise<{ ticker: string }> }) {
  const { ticker } = await params;
  return (
    <Suspense fallback={<LoadingFallback />}>
      <AnalysisClient ticker={ticker} />
    </Suspense>
  );
}
