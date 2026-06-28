import { GraduationCap, AlertTriangle, FileText } from "lucide-react";

export function ResearchDisclaimer() {
  return (
    <section className="px-6 py-16 border-t border-border/20">
      <div className="max-w-3xl mx-auto">
        <div className="rounded-2xl border border-border/15 bg-card/8 p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="flex size-9 items-center justify-center rounded-xl bg-amber-500/8 ring-1 ring-amber-500/15">
              <GraduationCap className="size-4.5 text-amber-400/60" />
            </div>
            <h3 className="text-sm font-semibold text-foreground/70">Research Disclaimer</h3>
          </div>

          <div className="space-y-3 text-[13px] text-muted-foreground/50 leading-relaxed">
            <p>
              FinTrace AI is a research prototype developed by [University] AI Lab for academic
              investigation into autonomous financial analysis systems. It is not intended for
              investment decision-making, financial advisory, or any commercial use.
            </p>
            <p>
              The system does not incorporate qualitative factors, management guidance, industry
              context, macroeconomic analysis, or other information that a professional equity
              analyst would consider when forming an investment opinion.
            </p>
            <p>
              All financial data is sourced from the SEC EDGAR system. While every effort is made
              to ensure accurate extraction and computation, the system may encounter non-standard
              XBRL tags, restated financials, or other reporting variations that affect data quality.
            </p>
          </div>

          <div className="flex items-start gap-2.5 rounded-lg border border-border/10 bg-card/10 p-3.5">
            <AlertTriangle className="size-4 shrink-0 text-amber-400/40 mt-0.5" />
            <p className="text-xs text-muted-foreground/40 leading-relaxed">
              This system produces AI-generated research outputs. All analyses should be
              independently verified before being used for any purpose. The [University] AI Lab
              assumes no liability for decisions made based on system outputs.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
