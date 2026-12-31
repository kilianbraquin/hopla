import type { QueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

// The toast outlives the row it comes from, which leaves the list: undoing is not the mutation of
// a component.
export function showUndoToast(
  queryClient: QueryClient,
  { message, undo }: { message: string; undo: () => Promise<void> },
): void {
  toast(message, {
    action: {
      label: m.action_undo(),
      onClick: () => {
        undo().then(
          () => invalidateDatabaseQueries(queryClient),
          () => toast.error(m.action_undo_failed()),
        );
      },
    },
  });
}
