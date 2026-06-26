"use client";

import { Bot } from "lucide-react";
import { cn } from "@/lib/utils";

interface AgentAvatarProps {
  active?: boolean;
  className?: string;
}

export function AgentAvatar({ active = false, className }: AgentAvatarProps) {
  return (
    <div className={cn("relative flex items-center justify-center", className)}>
      <div
        className={cn(
          "absolute inset-0 rounded-full opacity-0 transition-opacity duration-700",
          active && "animate-pulse opacity-100",
          "bg-gradient-to-tr from-sky-500/30 via-violet-500/20 to-transparent blur-xl",
        )}
      />
      <div
        className={cn(
          "relative flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500/15 to-violet-500/10 ring-1 ring-sky-500/20 transition-all duration-500",
          active && "from-sky-500/25 to-violet-500/20 ring-sky-500/40 scale-110",
        )}
      >
        <Bot
          className={cn(
            "size-5 text-sky-400 transition-all duration-500",
            active && "text-sky-300",
          )}
        />
      </div>
    </div>
  );
}
