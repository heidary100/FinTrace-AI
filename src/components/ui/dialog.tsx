"use client";

import { Dialog as BaseDialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function Dialog({ open, onClose, title, description, children, className }: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
        <BaseDialog.Popup className={cn(
          "fixed left-1/2 top-1/2 z-50 -translate-x-1/2 -translate-y-1/2",
          "mx-4 w-full max-w-5xl max-h-[85vh] overflow-y-auto",
          "rounded-2xl border border-border/40 bg-card/95 shadow-2xl backdrop-blur-xl",
          "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
          "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
          "transition-all duration-200",
          className,
        )}>
          <BaseDialog.Close
            className="absolute top-4 right-4 z-20 flex size-8 items-center justify-center rounded-full bg-muted/50 text-muted-foreground hover:bg-muted/80 transition-colors duration-200"
            aria-label="Close dialog"
          >
            <X className="size-4" />
          </BaseDialog.Close>
          {title && <BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>}
          {description && <BaseDialog.Description className="sr-only">{description}</BaseDialog.Description>}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
