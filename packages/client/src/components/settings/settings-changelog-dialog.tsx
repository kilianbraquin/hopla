import { useQuery } from "@tanstack/react-query";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { Markdown } from "@/components/markdown";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { focusOpenedDialog, restoreFocus } from "@/lib/dialog-focus";
import { releasesQueryOptions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

function Changelog() {
  // `isError` turns false while a failed read is made again: the message would come and go.
  const { data: releases, isFetched } = useQuery(releasesQueryOptions);

  if (releases === undefined) {
    return isFetched ? (
      <p className="text-sm text-destructive">{m.settings_changelog_load_failed()}</p>
    ) : null;
  }
  return (
    <div className="flex flex-col gap-8">
      {releases.map(({ version, description }) => (
        <Markdown key={version}>{description}</Markdown>
      ))}
    </div>
  );
}

export function ChangelogDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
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
          <DialogTitle className="min-w-0 flex-1 truncate text-base font-semibold">
            {m.settings_changelog()}
          </DialogTitle>
          <div className="-mr-2 flex @md:-mr-3">
            <DialogCloseButton />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 @md:px-6">
          <Changelog />
        </div>
      </DialogContent>
    </Dialog>
  );
}
