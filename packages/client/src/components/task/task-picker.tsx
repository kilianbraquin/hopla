import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { SearchItem } from "@/components/search-item";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import { PopoverContent } from "@/components/ui/popover";
import { useActiveTasks } from "@/lib/active-tasks";
import type { TaskSummary } from "@/lib/api";
import { useCommandQuery } from "@/lib/command-query";
import { parseNumber, parseTaskReference } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

const LISTED_CANDIDATE_COUNT = 20;

function putParentTasksFirst(tasks: TaskSummary[]): TaskSummary[] {
  return [
    ...tasks.filter((task) => task.subtaskProgress !== null),
    ...tasks.filter((task) => task.subtaskProgress === null),
  ];
}

function withoutCaseAndDiacritics(text: string): string {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

function hasEveryWordInTitleOrLinks({ title, links }: TaskSummary, query: string): boolean {
  const titleAndLinks = withoutCaseAndDiacritics([title, ...links].join(" "));
  return withoutCaseAndDiacritics(query)
    .split(/\s+/)
    .every((word) => titleAndLinks.includes(word));
}

export function TaskPicker({
  placeholder,
  isCandidate,
  onPick,
  onCreate,
}: {
  placeholder: string;
  isCandidate: (activeTask: TaskSummary) => boolean;
  onPick: (pickedTaskId: number) => void;
  onCreate?: (title: string) => void;
}) {
  const { query, trimmedQuery, changeQuery, nameOption, listRef } = useCommandQuery();
  const { activeTasks, haveActiveTasksLoadFailed, searchActiveTasks } = useActiveTasks();
  const referencedTaskId = parseTaskReference(trimmedQuery);
  const namedTaskId = referencedTaskId ?? parseNumber(trimmedQuery);

  function listCandidates(): TaskSummary[] {
    if (activeTasks === undefined) {
      return [];
    }
    const namedCandidates = activeTasks.filter(
      (activeTask) => activeTask.id === namedTaskId && isCandidate(activeTask),
    );
    if (referencedTaskId !== null) {
      return namedCandidates;
    }
    const matchingTasks = trimmedQuery === "" ? activeTasks : searchActiveTasks(trimmedQuery);
    const matchingCandidates = matchingTasks.filter(
      (matchingTask) => matchingTask.id !== namedTaskId && isCandidate(matchingTask),
    );
    return [...namedCandidates, ...putParentTasksFirst(matchingCandidates)].slice(
      0,
      LISTED_CANDIDATE_COUNT,
    );
  }
  const candidates = listCandidates();
  // A reference names a task that exists: it is not the title of a new one.
  const canCreate = onCreate !== undefined && trimmedQuery !== "" && referencedTaskId === null;
  // Enter picks the first option, and the search also finds tasks that are only close to the query:
  // it creates the task unless the first candidate has the typed words.
  const [firstCandidate] = candidates;
  const isCreationFirst =
    firstCandidate === undefined ||
    (firstCandidate.id !== namedTaskId &&
      !hasEveryWordInTitleOrLinks(firstCandidate, trimmedQuery));
  const creationItem = canCreate && (
    <SearchItem
      optionValue={nameOption("create")}
      icon={<IconPlus aria-hidden />}
      title={m.task_create_with_title({ title: trimmedQuery })}
      onSelect={() => {
        onCreate(trimmedQuery);
        changeQuery("");
      }}
    />
  );

  return (
    <Command
      shouldFilter={false}
      onKeyDown={(event) => {
        // The query is empty once a task is picked or created: a key held down would go on picking
        // the tasks the list then shows.
        if (event.key === "Enter" && event.repeat) {
          event.preventDefault();
        }
      }}
    >
      <CommandInput
        value={query}
        onValueChange={changeQuery}
        placeholder={placeholder}
        className="placeholder:text-muted-foreground"
      />
      <CommandList
        ref={listRef}
        // A click on a task keeps the focus in the field, to type the next one.
        onMouseDown={(event) => event.preventDefault()}
      >
        {haveActiveTasksLoadFailed && (
          <p className="py-6 text-center text-sm text-destructive">{m.tasks_load_failed()}</p>
        )}
        {activeTasks !== undefined && <CommandEmpty>{m.search_no_result()}</CommandEmpty>}
        {(candidates.length > 0 || canCreate) && (
          <CommandGroup>
            {isCreationFirst && creationItem}
            {candidates.map((candidate) => (
              <SearchItem
                key={candidate.id}
                optionValue={nameOption(String(candidate.id))}
                icon={<LabelledStatusIcon status={candidate.status} />}
                title={candidate.title}
                end={<TaskSubtaskProgress subtaskProgress={candidate.subtaskProgress} />}
                onSelect={() => {
                  onPick(candidate.id);
                  changeQuery("");
                }}
              />
            ))}
            {!isCreationFirst && creationItem}
          </CommandGroup>
        )}
      </CommandList>
    </Command>
  );
}

export function TaskPickerPopoverContent({
  className,
  ...props
}: ComponentProps<typeof PopoverContent>) {
  return (
    <PopoverContent
      className={cn("w-96 max-w-[calc(100vw-2rem)] gap-0 p-0", className)}
      {...props}
    />
  );
}
