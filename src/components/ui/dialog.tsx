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
  /** Hide the default floating close button (when the content provides its own) */
  hideCloseButton?: boolean;
}

export function Dialog({ open, onClose, title, description, children, className, hideCloseButton }: DialogProps) {
  return (
    <BaseDialog.Root open={open} onOpenChange={(next) => { if (!next) onClose(); }}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 transition-opacity duration-200" />
        <BaseDialog.Popup className={cn(
          "fixed z-50 bg-card/95 shadow-2xl backdrop-blur-xl",
          "data-[ending-style]:scale-95 data-[ending-style]:opacity-0",
          "data-[starting-style]:scale-95 data-[starting-style]:opacity-0",
          "transition-[transform,opacity] duration-200",
          // Mobile: full-screen
          "inset-0",
          // Desktop: centered large dialog with fixed height
          "sm:inset-auto sm:left-1/2 sm:top-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2",
          "sm:w-full sm:max-w-6xl sm:h-[90vh]",
          "sm:rounded-2xl sm:border sm:border-border/40",
          "overflow-hidden",
          className,
        )}>
          {!hideCloseButton && (
            <BaseDialog.Close
              className="absolute top-4 right-4 z-20 flex size-8 items-center justify-center rounded-full bg-muted/50 text-muted-foreground hover:bg-muted/80 transition-colors duration-200"
              aria-label="Close dialog"
            >
              <X className="size-4" />
            </BaseDialog.Close>
          )}
          {title && <BaseDialog.Title className="sr-only">{title}</BaseDialog.Title>}
          {description && <BaseDialog.Description className="sr-only">{description}</BaseDialog.Description>}
          {children}
        </BaseDialog.Popup>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
