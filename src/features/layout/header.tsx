import Link from "next/link";
import { BrainCircuit } from "lucide-react";

export function Header() {
  return (
    <header className="sticky top-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/60">
      <nav className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20 transition-all group-hover:bg-primary/15 group-hover:ring-primary/30">
            <BrainCircuit className="size-4 text-primary" />
          </div>
          <span className="text-sm font-semibold tracking-tight">
            Finance<span className="text-muted-foreground">Agent</span>
          </span>
        </Link>
      </nav>
    </header>
  );
}
