import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { type MouseEvent, useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import {
  createTask,
  markTaskSuggestionsSeen,
  setTaskSuggestionsIgnored,
  type TaskSuggestion,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { withSelectedTask } from "@/lib/selected-task";
import {
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// In the address, so that a reload and the Back button of the browser keep it.
const TASK_SUGGESTIONS_SEARCH_PARAM = "suggestions";
const OPEN_TASK_SUGGESTIONS = "open";

export function areTaskSuggestionsOpen(searchParams: URLSearchParams): boolean {
  return searchParams.get(TASK_SUGGESTIONS_SEARCH_PARAM) === OPEN_TASK_SUGGESTIONS;
}

export function withOpenTaskSuggestions(searchParams: URLSearchParams): URLSearchParams {
  const openSearchParams = new URLSearchParams(searchParams);
  openSearchParams.set(TASK_SUGGESTIONS_SEARCH_PARAM, OPEN_TASK_SUGGESTIONS);
  return openSearchParams;
}

export function withoutOpenTaskSuggestions(searchParams: URLSearchParams): URLSearchParams {
  const otherSearchParams = new URLSearchParams(searchParams);
  otherSearchParams.delete(TASK_SUGGESTIONS_SEARCH_PARAM);
  return otherSearchParams;
}

export type TaskSuggestionSection = {
  integrationId: SynchronizedIntegrationId;
  taskSuggestions: TaskSuggestion[];
};

// An inbox read before an integration was disabled can still list its suggestions, which are in no
// section.
export function useTaskSuggestionSections(
  taskSuggestions: TaskSuggestion[] | undefined = [],
): TaskSuggestionSection[] {
  return useEnabledSynchronizedIntegrationIds()
    .map((id) => ({
      integrationId: id,
      taskSuggestions: taskSuggestions.filter(({ integrationId }) => integrationId === id),
    }))
    .filter((section) => section.taskSuggestions.length > 0);
}

// Listing suggestions is showing them to the user, the ones that come in the meantime included.
export function useTaskSuggestionsMarkedSeen(taskSuggestions: TaskSuggestion[] | undefined): void {
  const queryClient = useQueryClient();
  const { mutate: markSeen } = useMutation({
    mutationFn: markTaskSuggestionsSeen,
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.inbox_mark_suggestions_seen_failed()),
  });

  useEffect(() => {
    const unseenUrls = (taskSuggestions ?? []).filter(({ seen }) => !seen).map(({ url }) => url);
    if (unseenUrls.length > 0) {
      markSeen(unseenUrls);
    }
  }, [taskSuggestions, markSeen]);
}

// The toast that undoes outlives the row it comes from, which leaves the list: undoing is not
// the mutation of a component.
function restoreTaskSuggestions(queryClient: QueryClient, urls: string[]): void {
  setTaskSuggestionsIgnored(urls, false).then(
    () => invalidateDatabaseQueries(queryClient),
    () => toast.error(m.inbox_undo_failed()),
  );
}

// The second click of a double click would be one on the suggestions that take the place of the ones
// the first click handled.
export function isRepeatedClick({ detail }: MouseEvent): boolean {
  return detail > 1;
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

export function useCreateSuggestedTask(integrationId: SynchronizedIntegrationId) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  // The toast outlives the row it comes from: it reads the address when it is clicked.
  function openCreatedTask(createdTaskId: number) {
    const { pathname, search } = window.location;
    const searchParams = withoutOpenTaskSuggestions(new URLSearchParams(search));
    navigate({ pathname, search: withSelectedTask(searchParams, createdTaskId).toString() });
  }

  return useMutation({
    mutationFn: ({ suggestion, projectId }: { suggestion: TaskSuggestion; projectId?: number }) =>
      createTask({
        title: SYNCHRONIZED_INTEGRATIONS[integrationId].getCreatedTaskTitle(suggestion),
        status: "NEXT",
        projectId,
        links: [suggestion.url],
      }),
    onSuccess: (createdTaskId) => {
      toast(m.inbox_task_created(), {
        action: { label: m.inbox_task_open(), onClick: () => openCreatedTask(createdTaskId) },
      });
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.task_create_failed()),
  });
}
