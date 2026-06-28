"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

interface TabsRootProps {
  children: React.ReactNode;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  className?: string;
}

interface TabsListProps {
  children: React.ReactNode;
  className?: string;
}

interface TabsTriggerProps {
  children: React.ReactNode;
  value: string;
  className?: string;
}

interface TabsContentProps {
  children: React.ReactNode;
  value: string;
  className?: string;
}

const TabsContext = React.createContext<{
  value: string;
  onValueChange?: (value: string) => void;
} | null>(null);

function TabsRoot({ children, defaultValue = "", onValueChange, className }: TabsRootProps) {
  const [value, setValue] = React.useState(defaultValue);

  const handleValueChange = (newValue: string) => {
    setValue(newValue);
    onValueChange?.(newValue);
  };

  return (
    <TabsContext.Provider value={{ value, onValueChange: handleValueChange }}>
      <div className={cn("w-full", className)}>{children}</div>
    </TabsContext.Provider>
  );
}

function TabsList({ children, className }: TabsListProps) {
  return (
    <div className={cn("flex items-center overflow-x-auto scrollbar-none", className)}>
      {children}
    </div>
  );
}

function TabsTrigger({ children, value, className }: TabsTriggerProps) {
  const ctx = React.useContext(TabsContext);
  const isActive = ctx?.value === value;

  return (
    <button
      onClick={() => ctx?.onValueChange?.(value)}
      className={cn(
        "relative px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium whitespace-nowrap transition-colors duration-200 shrink-0",
        "focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:rounded-md",
        isActive
          ? "text-foreground/90 after:absolute after:inset-x-2 after:-bottom-px after:h-0.5 after:bg-primary after:rounded-full after:origin-center after:transition-transform after:duration-200"
          : "text-muted-foreground/40 hover:text-foreground/60",
        className,
      )}
    >
      {children}
    </button>
  );
}

function TabsContent({ children, value, className }: TabsContentProps) {
  const ctx = React.useContext(TabsContext);
  if (ctx?.value !== value) return null;

  return (
    <div className={cn("w-full animate-tab-enter", className)}>
      {children}
    </div>
  );
}

export { TabsRoot, TabsList, TabsTrigger, TabsContent };
