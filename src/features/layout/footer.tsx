import { Bot } from "lucide-react";

export function Footer() {
  return (
    <footer className="border-t border-border/30 mt-auto">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
              <Bot className="size-3.5 text-primary" />
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              FinanceAgent — Autonomous Financial Intelligence System
            </span>
          </div>

          <p className="text-xs text-muted-foreground/60 text-center sm:text-right max-w-md leading-relaxed">
            FinanceAgent is a research prototype. Not financial advice.
          </p>
        </div>
      </div>
    </footer>
  );
}
