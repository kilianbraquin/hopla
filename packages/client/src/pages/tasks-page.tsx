import { type RefObject, useEffect, useRef } from "react";
import { useSearchParams } from "react-router";
import { InboxFailuresIndicator } from "@/components/inbox/inbox-failures-indicator";
import { TaskSuggestions } from "@/components/inbox/inbox-task-suggestions";
import { TaskSuggestionsButton } from "@/components/inbox/inbox-task-suggestions-button";
import { PageTitle } from "@/components/layout/page-header";
import { TaskList } from "@/components/task/task-list";
import { isNothingFocused } from "@/lib/dialog-focus";
import { areTaskSuggestionsOpen } from "@/lib/inbox-task-suggestions";
import { TASKS_PAGE } from "@/lib/tasks-page";

function focusIfNothingFocused(buttonRef: RefObject<HTMLButtonElement | null>) {
  if (isNothingFocused()) {
    buttonRef.current?.focus();
  }
}

export function TasksPage() {
  const [searchParams] = useSearchParams();
  const areSuggestionsOpen = areTaskSuggestionsOpen(searchParams);
  const suggestionsButtonRef = useRef<HTMLButtonElement>(null);

  // The suggestions take the focus with them when they close, unless a link of the sidebar has it.
  useEffect(() => {
    if (areSuggestionsOpen) {
      return () => focusIfNothingFocused(suggestionsButtonRef);
    }
  }, [areSuggestionsOpen]);

  if (areSuggestionsOpen) {
    return <TaskSuggestions />;
  }
  return (
    <TaskList
      view="tasks"
      filters={{ archived: false }}
      title={<PageTitle title={TASKS_PAGE.title} icon={TASKS_PAGE.icon} />}
      actions={
        <>
          <InboxFailuresIndicator />
          <TaskSuggestionsButton ref={suggestionsButtonRef} />
        </>
      }
    />
  );
}
