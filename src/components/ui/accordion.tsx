"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

interface AccordionItem {
  id: string;
  title: string;
  icon?: React.ComponentType<{ className?: string }>;
  content: ReactNode;
  defaultOpen?: boolean;
}

interface AccordionProps {
  items: AccordionItem[];
  className?: string;
  allowMultiple?: boolean;
}

export function Accordion({ items, className, allowMultiple = false }: AccordionProps) {
  const [openItems, setOpenItems] = useState<Set<string>>(
    () => new Set(items.filter((i) => i.defaultOpen).map((i) => i.id))
  );

  const toggle = (id: string) => {
    setOpenItems((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        if (!allowMultiple) next.clear();
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className={cn("divide-y divide-border/40", className)}>
      {items.map((item) => {
        const isOpen = openItems.has(item.id);
        return (
          <div key={item.id}>
            <button
              onClick={() => toggle(item.id)}
              className={cn(
                "flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors",
                "hover:bg-muted/30 rounded-sm",
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.icon && <item.icon className="size-4 shrink-0 text-muted-foreground" />}
                <span className="text-sm font-medium">{item.title}</span>
              </div>
              <ChevronDown
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform duration-200",
                  isOpen && "rotate-180",
                )}
              />
            </button>
            <div
              className={cn(
                "overflow-hidden transition-all duration-200",
                isOpen ? "max-h-[9999px] opacity-100" : "max-h-0 opacity-0",
              )}
            >
              <div className="px-4 pb-4">{item.content}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
