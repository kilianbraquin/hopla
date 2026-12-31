import { TaskSuggestionRow } from "@/components/inbox/inbox-task-suggestion-row";
import { SectionHeader } from "@/components/section-header";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { Button } from "@/components/ui/button";
import type { TaskSuggestion } from "@/lib/api";
import { useTaskSuggestionFocus } from "@/lib/inbox-task-suggestion-focus";
import { type TaskSuggestionSection, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { SYNCHRONIZED_INTEGRATIONS } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// As tall as a line of the title of its section, so that a section with one is as tall as a
// section without.
function IgnoreAllAction({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  const ignoreAll = useIgnoreTaskSuggestions();
  return (
    <Button
      variant="ghost"
      size="xs"
      className="text-muted-foreground"
      onClick={() => ignoreAll.mutate(taskSuggestions.map((suggestion) => suggestion.url))}
    >
      {m.inbox_ignore_all()}
    </Button>
  );
}

function TaskSuggestionSectionHeader({
  section: { integrationId, taskSuggestions },
}: {
  section: TaskSuggestionSection;
}) {
  return (
    <SectionHeader
      action={taskSuggestions.length > 1 && <IgnoreAllAction taskSuggestions={taskSuggestions} />}
    >
      {/* A logo fills its box, so it looks bigger than the icon of a project of the same size, and lower
          than the title, whose capital letters are centered half a pixel above the middle of the line. */}
      <span className="shrink-0 -translate-y-[0.5px] scale-90">
        <LinkServiceIcon service={integrationId} />
      </span>
      {SYNCHRONIZED_INTEGRATIONS[integrationId].taskSuggestionsTitle}
    </SectionHeader>
  );
}

export function TaskSuggestionSections({ sections }: { sections: TaskSuggestionSection[] }) {
  const urls = sections.flatMap((section) => section.taskSuggestions.map(({ url }) => url));
  const { listRef, currentUrl, getRowElementProps } = useTaskSuggestionFocus(urls);

  return (
    // The space below lets the last row scroll above a toast.
    <div ref={listRef} className="flex flex-col gap-10 pb-16">
      {sections.map((section) => (
        <section key={section.integrationId}>
          <TaskSuggestionSectionHeader section={section} />
          <div role="list">
            {section.taskSuggestions.map((suggestion) => (
              <TaskSuggestionRow
                key={suggestion.url}
                integrationId={section.integrationId}
                suggestion={suggestion}
                isCurrent={suggestion.url === currentUrl}
                getElementProps={(elementName) =>
                  getRowElementProps({ url: suggestion.url, elementName })
                }
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
