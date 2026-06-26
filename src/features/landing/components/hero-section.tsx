import { COMPANIES } from "@/types";
import { CompanyButton } from "./company-button";

export function HeroSection() {
  return (
    <section className="flex flex-col items-center justify-center flex-1 px-6 py-24">
      <div className="max-w-2xl mx-auto text-center space-y-8">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
          Financial Intelligence Agent
        </h1>
        <p className="text-lg text-muted-foreground max-w-lg mx-auto">
          Analyze SEC filings using an autonomous AI agent.
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4">
          {COMPANIES.map((company) => (
            <CompanyButton key={company.ticker} company={company} />
          ))}
        </div>
      </div>
    </section>
  );
}
