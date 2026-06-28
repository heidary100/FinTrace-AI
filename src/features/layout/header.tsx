import Link from "next/link";

function FinTraceLogo() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="text-primary">
      <path d="M3 20L9 12L13 16L21 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M21 12V4H13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5" />
    </svg>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/40 bg-background/85 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/8 ring-1 ring-primary/15 transition-all group-hover:bg-primary/12 group-hover:ring-primary/25">
            <FinTraceLogo />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            FinTrace<span className="text-muted-foreground font-normal"> AI</span>
          </span>
        </Link>

        <div className="flex items-center gap-6">
          <span className="hidden sm:inline text-xs text-muted-foreground/60 font-medium tracking-wide">
            Evidence-Based Autonomous Financial Intelligence — Research Prototype
          </span>
        </div>
      </nav>
    </header>
  );
}
