function FinTraceLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary">
      <path d="M3 20L9 12L13 16L21 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 12V4H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-border/25 mt-auto">
      <div className="mx-auto max-w-7xl px-6 py-8">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/8 ring-1 ring-primary/15">
              <FinTraceLogo />
            </div>
            <span className="text-xs font-medium text-muted-foreground/70">
              FinTrace AI — Evidence-Based Autonomous Financial Intelligence
            </span>
          </div>

          <p className="text-xs text-muted-foreground/40 text-center sm:text-right max-w-md leading-relaxed">
            FinTrace AI is a research prototype developed by [University] AI Lab. Not financial advice. All data sourced from SEC EDGAR.
          </p>
        </div>
      </div>
    </footer>
  );
}
