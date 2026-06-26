"use client";

import { useState, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { Loader2 } from "lucide-react";
import { COMPANIES } from "@/types";
import { CompanyButton } from "./company-button";

export function HeroSection() {
  const [selectedTicker, setSelectedTicker] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  async function handleSelect(ticker: string) {
    abortRef.current?.abort();
    setSelectedTicker(ticker);
    setResponse("");
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticker }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const err = await res.json();
        setResponse(`**Error:** ${err.error}`);
        setLoading(false);
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) {
        setResponse("**Error:** No response body");
        setLoading(false);
        return;
      }

      const decoder = new TextDecoder();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        setResponse((prev) => prev + chunk);
      }
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") return;
      setResponse(`**Error:** ${error instanceof Error ? error.message : "Request failed"}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flex flex-col items-center flex-1 px-6 py-24">
      <div className="max-w-2xl mx-auto text-center space-y-8 w-full">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Financial Intelligence Agent
        </h1>
        <p className="text-lg text-muted-foreground max-w-lg mx-auto">
          Analyze SEC filings using an autonomous AI agent.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4">
          {COMPANIES.map((company) => (
            <CompanyButton
              key={company.ticker}
              company={company}
              onSelect={handleSelect}
              disabled={loading}
              isSelected={selectedTicker === company.ticker}
            />
          ))}
        </div>
      </div>

      {loading && (
        <div className="mt-12 flex items-center gap-2 text-muted-foreground">
          <Loader2 className="size-4 animate-spin" />
          <span>Analyzing {selectedTicker} filings...</span>
        </div>
      )}

      {response && !loading && (
        <div className="mt-12 max-w-3xl w-full mx-auto">
          <div className="rounded-lg border bg-card p-6 text-card-foreground">
            <div className="text-sm leading-relaxed space-y-2 [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:font-semibold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:my-1 [&_strong]:font-semibold [&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs">
              <ReactMarkdown>{response}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
