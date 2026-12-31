import { IconPlus } from "@tabler/icons-react";
import { type ComponentProps, type ReactNode, useRef } from "react";
import { LabelledProjectIcon } from "@/components/project-icon";
import { SearchItem } from "@/components/search-item";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskReferencePill } from "@/components/task/task-reference-pill";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { useActiveTasks } from "@/lib/active-tasks";
import type { TaskSummary } from "@/lib/api";
import { useCommandQuery } from "@/lib/command-query";
import { restoreFocus } from "@/lib/dialog-focus";
import { recognizeLink } from "@/lib/links";
import { parseNumber, parseTaskReference } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

const LISTED_CANDIDATE_COUNT = 20;

function splitWords(text: string): string[] {
  const textWithoutCaseAndDiacritics = text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return textWithoutCaseAndDiacritics.split(/[^\p{L}\p{N}]+/u).filter((word) => word !== "");
}

// A link counts for its label, such as the key of a ticket: every address holds words like "https"
// or "github".
function hasEveryWordInTitleOrLinks({ title, links }: TaskSummary, query: string): boolean {
  if (links.includes(query)) {
    return true;
  }
  const linkLabels = links.map((url) => recognizeLink(url)?.label ?? "");
  const words = splitWords([title, ...linkLabels].join(" "));
  return splitWords(query).every((queryWord) => words.some((word) => word.startsWith(queryWord)));
}

// Picking a task can also change a project or take a subtask out of its parent task: the row tells it.
function CandidateRowEnd({
  candidate: { project, parentTask, subtaskProgress },
}: {
  candidate: TaskSummary;
}) {
  return (
    <>
      {parentTask !== null && (
        <span title={parentTask.title} className="flex">
          <span className="sr-only">{m.label_parent_task()}</span>
          <TaskReferencePill task={parentTask} />
        </span>
      )}
      <TaskSubtaskProgress subtaskProgress={subtaskProgress} />
      <LabelledProjectIcon project={project} />
    </>
  );
}

export function TaskPicker({
  placeholder,
  keepCandidates,
  rankWithoutQuery,
  onPick,
  onCreate,
}: {
  placeholder: string;
  keepCandidates: (tasks: TaskSummary[]) => TaskSummary[];
  // The lowest rank comes first.
  rankWithoutQuery: (candidate: TaskSummary) => number;
  onPick: (pickedTaskId: number) => void;
  onCreate?: (title: string) => void;
}) {
  const { query, trimmedQuery, changeQuery, nameOption, listRef } = useCommandQuery();
  const { activeTasks, haveActiveTasksLoadFailed, searchActiveTasks } = useActiveTasks();
  const hasJustPickedRef = useRef(false);
  const referencedTaskId = parseTaskReference(trimmedQuery);
  const namedTaskId = referencedTaskId ?? parseNumber(trimmedQuery);

  function startNextPick() {
    changeQuery("");
    hasJustPickedRef.current = true;
  }

  function listCandidates(): TaskSummary[] {
    if (activeTasks === undefined) {
      return [];
    }
    const namedCandidates = keepCandidates(activeTasks.filter(({ id }) => id === namedTaskId));
    if (referencedTaskId !== null) {
      return namedCandidates;
    }
    if (trimmedQuery === "") {
      return keepCandidates(activeTasks)
        .toSorted((a, b) => rankWithoutQuery(a) - rankWithoutQuery(b))
        .slice(0, LISTED_CANDIDATE_COUNT);
    }
    const matchingCandidates = keepCandidates(
      searchActiveTasks(trimmedQuery).filter(({ id }) => id !== namedTaskId),
    );
    return [...namedCandidates, ...matchingCandidates].slice(0, LISTED_CANDIDATE_COUNT);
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
        startNextPick();
      }}
    />
  );

  return (
    <Command
      shouldFilter={false}
      onKeyDown={(event) => {
        // The query is empty once a task is picked or created: Enter pressed twice or held down
        // would pick a task that the list then shows.
        if (event.key !== "Enter") {
          hasJustPickedRef.current = false;
        } else if (event.repeat || (hasJustPickedRef.current && query === "")) {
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
                end={<CandidateRowEnd candidate={candidate} />}
                onSelect={() => {
                  onPick(candidate.id);
                  startNextPick();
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

export function TaskPickerPopover(props: Omit<ComponentProps<typeof Popover>, "modal">) {
  // Modal, as the dialog of a task blocks the scroll of what is outside of it, which the popover is.
  return <Popover {...props} modal />;
}

export function TaskPickerPopoverContent(
  props: Omit<ComponentProps<typeof PopoverContent>, "className">,
) {
  return <PopoverContent {...props} className="w-96 max-w-[calc(100vw-2rem)] gap-0 p-0" />;
}

export function TaskPickerDialog({
  title,
  open,
  onOpenChange,
  children,
}: {
  title: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-1/3 translate-y-0 overflow-hidden p-0"
        onCloseAutoFocus={restoreFocus}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  );
}
