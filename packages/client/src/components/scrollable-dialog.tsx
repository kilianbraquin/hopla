import type { ReactNode } from "react";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { focusOpenedDialog, restoreFocus } from "@/lib/dialog-focus";

export function ScrollableDialog({
  title,
  icon,
  headerActions,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  icon?: ReactNode;
  headerActions?: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        // In a narrow window, a toast is as wide as the dialog, which leaves its place below.
        className="@container flex max-h-3/4 flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 sm:max-w-180"
        onOpenAutoFocus={focusOpenedDialog}
        onCloseAutoFocus={restoreFocus}
      >
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-2 @md:px-6">
          <DialogTitle className="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold [&>svg]:size-5 [&>svg]:shrink-0">
            {icon}
            <span className="truncate">{title}</span>
          </DialogTitle>
          <div className="-mr-2 flex items-center gap-2 @md:-mr-3">
            {headerActions}
            <DialogCloseButton />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 @md:px-6">{children}</div>
      </DialogContent>
    </Dialog>
  );
}
