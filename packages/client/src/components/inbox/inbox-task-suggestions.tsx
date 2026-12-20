import { IconChevronDown, IconPlus, IconX } from "@tabler/icons-react";
import { type QueryClient, useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import {
  InboxRowAction,
  InboxSection,
  InboxSectionAction,
  PENDING_ROW_CLASS_NAME,
} from "@/components/inbox/inbox-section";
import { TaskSuggestionDetails } from "@/components/inbox/inbox-task-suggestion-details";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  createTask,
  type IntegrationId,
  setTaskSuggestionsIgnored,
  type TaskSuggestion,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useProjects } from "@/lib/projects";
import { withSelectedTask } from "@/lib/selected-task";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

// The toast that undoes outlives the row it comes from, which leaves the list: undoing is not
// the mutation of a component.
function restoreSuggestions(queryClient: QueryClient, urls: string[]): void {
  setTaskSuggestionsIgnored(urls, false).then(
    () => invalidateDatabaseQueries(queryClient),
    () => toast.error(m.inbox_undo_failed()),
  );
}

// Each row and the title of the section have their own mutation, so that suggestions ignored
// one right after the other do not wait for each other.
function useIgnoreSuggestions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (urls: string[]) => setTaskSuggestionsIgnored(urls, true),
    onSuccess: (_nothing, urls) => {
      toast(
        urls.length === 1
          ? m.inbox_suggestion_ignored()
          : m.inbox_suggestions_ignored({ count: urls.length }),
        { action: { label: m.inbox_undo(), onClick: () => restoreSuggestions(queryClient, urls) } },
      );
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.inbox_ignore_failed()),
  });
}

function TaskSuggestionCreateMenu({ onCreate }: { onCreate: (projectId?: number) => void }) {
  const projects = useProjects();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* A narrow page leaves its width to the title of the suggestion. */}
        <Button variant="outline" size="xs" className="px-1.5 @md/page-column:px-2">
          <IconPlus className="@md/page-column:hidden" aria-hidden />
          <span className="sr-only @md/page-column:not-sr-only">{m.action_create()}</span>
          <IconChevronDown
            className="hidden text-muted-foreground @md/page-column:block"
            aria-hidden
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto max-w-72">
        <DropdownMenuItem onSelect={() => onCreate()}>
          <TaskProjectLabel project={null} />
        </DropdownMenuItem>
        {projects.length > 0 && <DropdownMenuSeparator />}
        {projects.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => onCreate(project.id)}>
            <TaskProjectLabel project={project} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function TaskSuggestionRow({ suggestion }: { suggestion: TaskSuggestion }) {
  const queryClient = useQueryClient();
  const [, setSearchParams] = useSearchParams();
  const ignore = useIgnoreSuggestions();
  const create = useMutation({
    mutationFn: (projectId?: number) =>
      createTask({ title: suggestion.title, status: "TODO", projectId, links: [suggestion.url] }),
    onSuccess: (createdTaskId) => {
      // The new task is selected over the inbox, where its title can be given its own words.
      setSearchParams((searchParams) => withSelectedTask(searchParams, createdTaskId));
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.task_create_failed()),
  });
  const isPending = create.isPending || ignore.isPending;

  return (
    <div
      role="listitem"
      aria-busy={isPending}
      className={cn(
        "-mx-2 flex items-start rounded-md text-sm transition-colors duration-100 focus-within:bg-muted/50 hover:bg-muted/50",
        isPending && PENDING_ROW_CLASS_NAME,
      )}
    >
      <a
        href={suggestion.url}
        target="_blank"
        rel="noreferrer"
        className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-md py-1.5 pr-3 pl-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="leading-5 wrap-break-word">{suggestion.title}</span>
        <TaskSuggestionDetails url={suggestion.url} />
      </a>
      <span className="flex shrink-0 items-center gap-1.5 py-1 pr-1">
        <TaskSuggestionCreateMenu onCreate={(projectId) => create.mutate(projectId)} />
        <InboxRowAction
          label={m.inbox_ignore()}
          icon={<IconX aria-hidden />}
          onClick={() => ignore.mutate([suggestion.url])}
        />
      </span>
    </div>
  );
}

type SuggestingIntegrationId = Extract<IntegrationId, "jira" | "github">;

const SUGGESTION_SECTIONS: { integrationId: SuggestingIntegrationId; title: string }[] = [
  { integrationId: "jira", title: m.inbox_assigned_issues() },
  { integrationId: "github", title: m.inbox_pull_requests_to_review() },
];

function TaskSuggestionSection({
  integrationId,
  title,
  taskSuggestions,
}: {
  integrationId: SuggestingIntegrationId;
  title: string;
  taskSuggestions: TaskSuggestion[];
}) {
  const ignoreAll = useIgnoreSuggestions();
  // The inbox read before the integration was disabled can still list its suggestions.
  const isIntegrationEnabled = useIsIntegrationEnabled(integrationId);

  if (!isIntegrationEnabled || taskSuggestions.length === 0) {
    return null;
  }

  return (
    <InboxSection
      icon={<LinkServiceIcon service={integrationId} />}
      title={title}
      action={
        taskSuggestions.length > 1 && (
          <InboxSectionAction
            label={m.inbox_ignore_all()}
            onClick={() => ignoreAll.mutate(taskSuggestions.map((suggestion) => suggestion.url))}
          />
        )
      }
    >
      <div role="list">
        {taskSuggestions.map((suggestion) => (
          <TaskSuggestionRow key={suggestion.url} suggestion={suggestion} />
        ))}
      </div>
    </InboxSection>
  );
}

export function InboxTaskSuggestions({ taskSuggestions }: { taskSuggestions: TaskSuggestion[] }) {
  return (
    <div className="flex flex-col gap-6">
      {SUGGESTION_SECTIONS.map(({ integrationId, title }) => (
        <TaskSuggestionSection
          key={integrationId}
          integrationId={integrationId}
          title={title}
          taskSuggestions={taskSuggestions.filter(
            (suggestion) => suggestion.integrationId === integrationId,
          )}
        />
      ))}
    </div>
  );
}
