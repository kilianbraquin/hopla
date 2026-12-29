import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { setTaskSuggestionsIgnored } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

// The toast that undoes outlives the row it comes from, which leaves the list: undoing is not
// the mutation of a component.
function restoreTaskSuggestions(queryClient: QueryClient, urls: string[]): void {
  setTaskSuggestionsIgnored(urls, false).then(
    () => invalidateDatabaseQueries(queryClient),
    () => toast.error(m.inbox_undo_failed()),
  );
}

// Each row and the title of the section have their own mutation, so that suggestions ignored
// one right after the other do not wait for each other.
export function useIgnoreTaskSuggestions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (urls: string[]) => setTaskSuggestionsIgnored(urls, true),
    onSuccess: (_nothing, urls) => {
      toast(
        urls.length === 1
          ? m.inbox_suggestion_ignored()
          : m.inbox_suggestions_ignored({ count: urls.length }),
        {
          action: {
            label: m.inbox_undo(),
            onClick: () => restoreTaskSuggestions(queryClient, urls),
          },
        },
      );
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.inbox_ignore_failed()),
  });
}
