import type { ComponentProps, ReactNode } from "react";
import { DialogCloseButton } from "@/components/dialog-close-button";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { restoreFocus } from "@/lib/dialog-focus";

export function DialogHeaderBesideCloseButton({
  title,
  explanation,
}: {
  title: ReactNode;
  explanation: string;
}) {
  return (
    // Its padding leaves room for the close button.
    <DialogHeader className="gap-1.5 pr-8">
      <DialogTitle className="leading-snug wrap-anywhere">{title}</DialogTitle>
      <DialogDescription>{explanation}</DialogDescription>
    </DialogHeader>
  );
}

export function DialogContentWithCloseButton({
  onOpenAutoFocus,
  children,
}: Pick<ComponentProps<typeof DialogContent>, "onOpenAutoFocus" | "children">) {
  return (
    <DialogContent
      showCloseButton={false}
      className="max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto max-sm:p-4 sm:max-w-lg"
      onOpenAutoFocus={onOpenAutoFocus}
      onCloseAutoFocus={restoreFocus}
    >
      {children}
      {/* Last, as Radix focuses the first field or button of a dialog that opens. */}
      <div className="absolute top-4 right-4">
        <DialogCloseButton />
      </div>
    </DialogContent>
  );
}
