import { type ComponentProps, type ReactNode, useRef } from "react";
import { SearchItem } from "@/components/search-item";
import {
  NewTaskPill,
  TaskReferencePill,
  taskReferencePillWidthStyle,
} from "@/components/task/task-reference-pill";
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
import type { TaskStatus, TaskSummary } from "@/lib/api";
import { useCommandQuery } from "@/lib/command-query";
import { restoreFocus } from "@/lib/dialog-focus";
import { parseNumber, parseTaskReference } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

const LISTED_CANDIDATE_COUNT = 20;
const NEW_TASK_STATUS: TaskStatus = "BACKLOG";

export function TaskPicker({
  task,
  placeholder,
  canPick,
  sortWithoutQuery = (tasks) => tasks,
  onPick,
  onCreate,
}: {
  task: Pick<TaskSummary, "id">;
  placeholder: string;
  canPick: (otherTask: TaskSummary) => boolean;
  sortWithoutQuery?: (tasks: TaskSummary[]) => TaskSummary[];
  onPick: (pickedTaskId: number) => void;
  onCreate?: (newTask: Pick<TaskSummary, "title" | "status">) => void;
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

  function listTasks(): TaskSummary[] {
    if (activeTasks === undefined) {
      return [];
    }
    if (trimmedQuery === "") {
      return sortWithoutQuery(activeTasks);
    }
    const namedTasks = activeTasks.filter(({ id }) => id === namedTaskId);
    if (referencedTaskId !== null) {
      return namedTasks;
    }
    const matchingTasks = searchActiveTasks(trimmedQuery).filter(({ id }) => id !== namedTaskId);
    return [...namedTasks, ...matchingTasks];
  }
  const candidates = listTasks()
    .filter((otherTask) => otherTask.id !== task.id && canPick(otherTask))
    .slice(0, LISTED_CANDIDATE_COUNT);
  // A reference names a task that exists: it is not the title of a new one.
  const canCreate = onCreate !== undefined && trimmedQuery !== "" && referencedTaskId === null;
  // Enter picks the first option. A typed title also finds the tasks that only share its words: a
  // number alone tells that an existing task is wanted.
  const isCreationFirst = candidates[0]?.id !== namedTaskId;
  const creationItem = canCreate && (
    <SearchItem
      optionValue={nameOption("create")}
      start={<NewTaskPill status={NEW_TASK_STATUS} />}
      title={m.task_create_with_title({ title: trimmedQuery })}
      onSelect={() => {
        onCreate({ title: trimmedQuery, status: NEW_TASK_STATUS });
        startNextPick();
      }}
    />
  );

  return (
    <Command
      shouldFilter={false}
      style={taskReferencePillWidthStyle(activeTasks ?? [])}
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
                start={<TaskReferencePill task={candidate} />}
                title={candidate.title}
                end={<TaskSubtaskProgress subtaskProgress={candidate.subtaskProgress} />}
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
