import { IconInbox } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useLayoutEffect, useState } from "react";
import { useSearchParams } from "react-router";
import { DialogCloseButton } from "@/components/dialog-close-button";
import { InboxSynchronizationFailures } from "@/components/inbox/inbox-synchronization";
import { TaskSuggestionSections } from "@/components/inbox/inbox-task-suggestion-sections";
import { SynchronizationIconButton } from "@/components/synchronization-button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty";
import { restoreFocus } from "@/lib/dialog-focus";
import { inboxQueryOptions, useIsInboxAvailable } from "@/lib/inbox";
import { areTaskSuggestionsOpen, withoutOpenTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { findSelectedTaskId } from "@/lib/selected-task";
import { listSynchronizationFailures } from "@/lib/synchronization";
import { useEnabledSynchronizedIntegrationIds } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

const TOP_MARGIN_IN_PIXELS = 16;
const BOTTOM_MARGIN_IN_PIXELS = 32;
// A toast is as wide as a narrow window: the dialog leaves it its place.
const NARROW_WINDOW_QUERY = "(width < 40rem)";
const NARROW_BOTTOM_MARGIN_IN_PIXELS = 88;

function centerThenHoldTop(dialog: HTMLElement) {
  dialog.style.top = "";
  dialog.style.translate = "";
  dialog.style.maxHeight = "";
  const bottomMargin = window.matchMedia(NARROW_WINDOW_QUERY).matches
    ? NARROW_BOTTOM_MARGIN_IN_PIXELS
    : BOTTOM_MARGIN_IN_PIXELS;
  const centeredTop = (window.innerHeight - dialog.offsetHeight) / 2;
  const lowestTop = window.innerHeight - bottomMargin - dialog.offsetHeight;
  const top = Math.max(TOP_MARGIN_IN_PIXELS, Math.min(centeredTop, lowestTop));
  dialog.style.top = `${top}px`;
  dialog.style.translate = "-50% 0";
  dialog.style.maxHeight = `${window.innerHeight - top - bottomMargin}px`;
}

// Centered again each time a suggestion is handled, the dialog would move the next one away from the
// pointer: its top stays where it was centered first, until the window is resized.
function useHeldTop(dialog: HTMLElement | null, isLoaded: boolean) {
  useLayoutEffect(() => {
    if (dialog === null || !isLoaded) {
      return;
    }
    const center = () => centerThenHoldTop(dialog);
    center();
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [dialog, isLoaded]);
}

function OpenTaskSuggestionsDialog({
  onClose,
  onNothingLeft,
}: {
  onClose: () => void;
  onNothingLeft: () => void;
}) {
  const [dialog, setDialog] = useState<HTMLDivElement | null>(null);
  const { data: inbox, isError } = useQuery(inboxQueryOptions(true));
  useHeldTop(dialog, inbox !== undefined);
  const enabledIntegrationIds = useEnabledSynchronizedIntegrationIds();
  const synchronization = inbox?.synchronization ?? null;
  const isNothingLeft =
    inbox !== undefined &&
    inbox.taskSuggestions.length === 0 &&
    listSynchronizationFailures(synchronization, enabledIntegrationIds).length === 0;

  useEffect(() => {
    if (isNothingLeft) {
      onNothingLeft();
    }
  }, [isNothingLeft, onNothingLeft]);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose();
        }
      }}
    >
      <DialogContent
        ref={setDialog}
        showCloseButton={false}
        aria-describedby={undefined}
        // The duration shadcn gives a dialog would animate its place.
        className="@container flex max-h-[calc(100svh-(--spacing(26)))] flex-col gap-0 overflow-hidden bg-background p-0 text-base text-foreground shadow-2xl ring-0 transition-none sm:max-h-[76svh] sm:max-w-180"
        onOpenAutoFocus={(event) => {
          // Focusing the first button of the dialog would open its tooltip.
          event.preventDefault();
          dialog?.focus();
        }}
        onCloseAutoFocus={restoreFocus}
      >
        <header className="flex shrink-0 items-center gap-2 border-b px-4 py-2 @md:px-6">
          <DialogTitle className="flex min-w-0 flex-1 items-center gap-2 text-base font-semibold [&>svg]:size-5 [&>svg]:shrink-0">
            <IconInbox aria-hidden />
            <span className="truncate">{m.inbox_task_suggestions()}</span>
          </DialogTitle>
          <div className="-mr-2 flex items-center gap-2 @md:-mr-3">
            <SynchronizationIconButton
              synchronization={synchronization}
              integrationIds={enabledIntegrationIds}
            />
            <DialogCloseButton />
          </div>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4 @md:px-6">
          {inbox === undefined && isError && (
            <p className="pt-4 text-destructive">{m.inbox_load_failed()}</p>
          )}
          {inbox !== undefined && (
            <>
              <InboxSynchronizationFailures synchronization={synchronization} className="pt-4" />
              {inbox.taskSuggestions.length === 0 ? (
                <Empty>
                  <EmptyHeader>
                    <EmptyMedia variant="icon">
                      <IconInbox aria-hidden />
                    </EmptyMedia>
                    <EmptyTitle>{m.inbox_empty()}</EmptyTitle>
                  </EmptyHeader>
                </Empty>
              ) : (
                <TaskSuggestionSections taskSuggestions={inbox.taskSuggestions} />
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TaskSuggestionsDialog() {
  const [searchParams, setSearchParams] = useSearchParams();
  const isInboxAvailable = useIsInboxAvailable();

  // The dialog of the selected task takes the place of this one rather than opening over it.
  if (
    !isInboxAvailable ||
    !areTaskSuggestionsOpen(searchParams) ||
    findSelectedTaskId(searchParams) !== null
  ) {
    return null;
  }
  return (
    <OpenTaskSuggestionsDialog
      onClose={() => setSearchParams(withoutOpenTaskSuggestions)}
      // The entry of the history is replaced: the Back button would lead to a dialog that closes at
      // once.
      onNothingLeft={() => setSearchParams(withoutOpenTaskSuggestions, { replace: true })}
    />
  );
}
