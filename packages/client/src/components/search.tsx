import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { skipToken, useQuery } from "@tanstack/react-query";
import Fuse, { type IFuseOptions } from "fuse.js";
import { type ReactNode, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { ProjectIcon } from "@/components/project-icon";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TagIcon } from "@/components/tag-icon";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { fetchTasks, NotFoundError, type TaskFilters, type TaskSummary } from "@/lib/api";
import { useProjects } from "@/lib/projects";
import { ARCHIVE_PAGE } from "@/lib/archive-page";
import { restoreFocus } from "@/lib/dialog-focus";
import { useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";
import type { MainPage } from "@/lib/main-page";
import { SETTINGS_PAGE } from "@/lib/settings-page";
import { withSelectedTask } from "@/lib/selected-task";
import { useTags } from "@/lib/tags";
import { taskQueryOptions } from "@/lib/task-query";
import { parseTaskReference } from "@/lib/task-reference";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { m } from "@/paraglide/messages.js";

export const SEARCH_HOTKEY: HotkeyChord = "Mod+K";
const LISTED_TASK_COUNT = 20;
const WITHOUT_OPTION_CHECK_MARK = "[&>svg:last-child]:hidden";
const ACTIVE_TASK_FILTERS: TaskFilters = { archived: false };

const MATCHING_OPTIONS = {
  threshold: 0.3,
  ignoreLocation: true,
  ignoreDiacritics: true,
} satisfies IFuseOptions<unknown>;

const TASK_FUSE_OPTIONS: IFuseOptions<TaskSummary> = {
  ...MATCHING_OPTIONS,
  keys: [
    { name: "title", weight: 3 },
    { name: "links", weight: 2 },
    { name: "tags.name", weight: 2 },
    { name: "project.name", weight: 1 },
  ],
  useTokenSearch: true,
  tokenMatch: "all",
};

type SearchablePage = { path: string; title: string; icon: ReactNode };
type SearchablePageGroup = { heading: string; pages: SearchablePage[] };

function toSearchablePage(page: MainPage): SearchablePage {
  return {
    path: `/${page.section}`,
    title: page.title,
    icon: <span className="flex text-muted-foreground [&>svg]:size-4">{page.icon}</span>,
  };
}

const INBOX_SEARCHABLE_PAGE = toSearchablePage(INBOX_PAGE);
const MAIN_PAGES = [TASKS_PAGE, ARCHIVE_PAGE, SETTINGS_PAGE].map(toSearchablePage);

function useSearchablePageGroups(): SearchablePageGroup[] {
  const projects = useProjects();
  const tags = useTags();
  const isInboxAvailable = useIsInboxAvailable();

  return [
    {
      heading: m.search_pages(),
      pages: isInboxAvailable ? [INBOX_SEARCHABLE_PAGE, ...MAIN_PAGES] : MAIN_PAGES,
    },
    {
      heading: m.label_projects(),
      pages: projects.map((project) => ({
        path: `/projects/${project.id}`,
        title: project.name,
        icon: <ProjectIcon project={project} />,
      })),
    },
    {
      heading: m.label_tags(),
      pages: tags.map((tag) => ({
        path: `/tags/${tag.id}`,
        title: tag.name,
        icon: <TagIcon className="text-muted-foreground" />,
      })),
    },
  ];
}

function searchPages(pages: SearchablePage[], query: string): SearchablePage[] {
  const fuse = new Fuse(pages, { ...MATCHING_OPTIONS, keys: ["title"] });
  return fuse.search(query).map((result) => result.item);
}

const NUMBER = /^\d+$/;

function parseNumber(text: string): number | null {
  return NUMBER.test(text) ? Number(text) : null;
}

function searchTasks(fuse: Fuse<TaskSummary>, query: string): TaskSummary[] {
  return fuse.search(query, { limit: LISTED_TASK_COUNT }).map((result) => result.item);
}

type ListedTask = Pick<TaskSummary, "id" | "title" | "status">;

// The backend refuses any other id or number of a pull request, which nothing has.
function isPositiveSafeInteger(value: number): boolean {
  return Number.isSafeInteger(value) && value > 0;
}

// The search only fetches the active tasks: a task the query names by its reference or by its id alone, and that is
// not one of them, is read from the backend, which finds it once archived too.
function useNamedTask(activeTasks: TaskSummary[] | undefined, namedTaskId: number | null) {
  const activeTask = activeTasks?.find((task) => task.id === namedTaskId);
  const isMissingFromActiveTasks =
    activeTasks !== undefined &&
    namedTaskId !== null &&
    isPositiveSafeInteger(namedTaskId) &&
    activeTask === undefined;
  const {
    data: readTask,
    error,
    isLoading,
    isLoadingError,
  } = useQuery(taskQueryOptions(isMissingFromActiveTasks ? String(namedTaskId) : undefined));
  const isNamedTaskNotFound = error instanceof NotFoundError;
  const namedTask: ListedTask | undefined =
    activeTask ?? (isNamedTaskNotFound ? undefined : readTask);

  return {
    namedTask,
    isNamedTaskLoading: isLoading,
    hasNamedTaskLoadFailed: isLoadingError && !isNamedTaskNotFound,
  };
}

// The task of a merged pull request is usually archived, which the active tasks leave out.
function usePullRequestTasks(pullRequestNumber: number | null) {
  const { data, isLoading, isLoadingError } = useQuery({
    queryKey: ["tasks", { pullRequestNumber }],
    queryFn:
      pullRequestNumber === null || !isPositiveSafeInteger(pullRequestNumber)
        ? skipToken
        : () => fetchTasks({ pullRequestNumber }),
  });

  return {
    pullRequestTasks: data ?? [],
    arePullRequestTasksLoading: isLoading,
    hasPullRequestTasksLoadFailed: isLoadingError,
  };
}

function keepFirstOfEachTask(tasks: ListedTask[]): ListedTask[] {
  return tasks.filter((task, index) => tasks.findIndex(({ id }) => id === task.id) === index);
}

function SearchItem({
  optionValue,
  icon,
  title,
  onSelect,
}: {
  optionValue: string;
  icon: ReactNode;
  title: string;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={optionValue} onSelect={onSelect} className={WITHOUT_OPTION_CHECK_MARK}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{title}</span>
    </CommandItem>
  );
}

function SearchPalette({ onPageShow }: { onPageShow: (path: string) => void }) {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const { data: activeTasks, isLoadingError: haveActiveTasksLoadFailed } = useQuery({
    queryKey: ["tasks", ACTIVE_TASK_FILTERS],
    queryFn: () => fetchTasks(ACTIVE_TASK_FILTERS),
  });
  const fuse = useMemo(() => new Fuse(activeTasks ?? [], TASK_FUSE_OPTIONS), [activeTasks]);
  const pageGroups = useSearchablePageGroups();
  const [searchParams] = useSearchParams();

  const trimmedQuery = query.trim();
  const isSearching = trimmedQuery !== "";
  const referencedTaskId = parseTaskReference(trimmedQuery);
  const queriedNumber = parseNumber(trimmedQuery);
  const namedTaskId = referencedTaskId ?? queriedNumber;
  const { namedTask, isNamedTaskLoading, hasNamedTaskLoadFailed } = useNamedTask(
    activeTasks,
    namedTaskId,
  );
  const { pullRequestTasks, arePullRequestTasksLoading, hasPullRequestTasksLoadFailed } =
    usePullRequestTasks(queriedNumber);
  const hasLoadFailed =
    haveActiveTasksLoadFailed || hasNamedTaskLoadFailed || hasPullRequestTasksLoadFailed;
  const areListedTasksKnown =
    activeTasks !== undefined &&
    !isNamedTaskLoading &&
    !arePullRequestTasksLoading &&
    !hasLoadFailed;

  function listTasks(): ListedTask[] {
    if (!isSearching) {
      return (activeTasks ?? []).slice(0, LISTED_TASK_COUNT);
    }
    const matchingTasks = referencedTaskId === null ? searchTasks(fuse, trimmedQuery) : [];
    return keepFirstOfEachTask([
      ...(namedTask === undefined ? [] : [namedTask]),
      ...pullRequestTasks,
      ...matchingTasks,
    ]).slice(0, LISTED_TASK_COUNT);
  }
  const listedTasks = listTasks();
  const matchingPageGroups = isSearching
    ? pageGroups
        .map((group) => ({ ...group, pages: searchPages(group.pages, trimmedQuery) }))
        .filter((group) => group.pages.length > 0)
    : [];

  // When the query changes, cmdk scrolls to the option that was selected before, if the new results still hold it.
  // An option named after the query is no longer that option, which leaves the list at the top it is scrolled back to.
  function nameOption(optionId: string): string {
    return `${trimmedQuery}:${optionId}`;
  }

  function changeQuery(changedQuery: string) {
    setQuery(changedQuery);
    listRef.current?.scrollTo({ top: 0 });
  }

  return (
    <Command shouldFilter={false}>
      <CommandInput
        value={query}
        onValueChange={changeQuery}
        placeholder={m.search_placeholder()}
        className="placeholder:text-muted-foreground"
      />
      <CommandList ref={listRef}>
        {hasLoadFailed && (
          <p className="py-6 text-center text-sm text-destructive">{m.tasks_load_failed()}</p>
        )}
        {areListedTasksKnown && <CommandEmpty>{m.search_no_result()}</CommandEmpty>}
        {matchingPageGroups.map(({ heading, pages }) => (
          <CommandGroup key={heading} heading={heading}>
            {pages.map((page) => (
              <SearchItem
                key={page.path}
                optionValue={nameOption(page.path)}
                icon={page.icon}
                title={page.title}
                onSelect={() => onPageShow(page.path)}
              />
            ))}
          </CommandGroup>
        ))}
        {listedTasks.length > 0 && (
          <CommandGroup heading={isSearching ? m.search_tasks() : m.search_recently_modified()}>
            {listedTasks.map((task) => {
              const selectedTaskSearch = `?${withSelectedTask(searchParams, task.id)}`;
              return (
                <SearchItem
                  key={task.id}
                  optionValue={nameOption(selectedTaskSearch)}
                  icon={<LabelledStatusIcon status={task.status} />}
                  title={task.title}
                  onSelect={() => onPageShow(selectedTaskSearch)}
                />
              );
            })}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

export function Search({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const navigate = useNavigate();

  useHotkey(SEARCH_HOTKEY, () => onOpenChange(true));

  function showPage(path: string) {
    onOpenChange(false);
    void navigate(path);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="top-1/3 translate-y-0 overflow-hidden p-0"
        onCloseAutoFocus={restoreFocus}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{m.search_title()}</DialogTitle>
          <DialogDescription>{m.search_description()}</DialogDescription>
        </DialogHeader>
        <SearchPalette onPageShow={showPage} />
      </DialogContent>
    </Dialog>
  );
}
