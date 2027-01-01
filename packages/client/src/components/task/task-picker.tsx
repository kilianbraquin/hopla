import { type ComponentProps, type ReactNode, useRef, useState } from "react";
import { SearchItem } from "@/components/search-item";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import {
  NewTaskPill,
  TaskReferencePill,
  taskReferencePillWidthStyle,
} from "@/components/task/task-pill";
import { TaskSubtaskProgress } from "@/components/task/task-subtask-progress";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PopoverContent } from "@/components/ui/popover";
import { useActiveTasks } from "@/lib/active-tasks";
import type { TaskStatus, TaskSummary } from "@/lib/api";
import { useCommandQuery } from "@/lib/command-query";
import { restoreFocus } from "@/lib/dialog-focus";
import { getProjectValue, useProjects } from "@/lib/projects";
import { parseNumber, parseTaskReference } from "@/lib/task-reference";
import { getTaskTitleClassName } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

const LISTED_CANDIDATE_COUNT_PER_PROJECT = 20;
export const NEW_TASK_STATUS: TaskStatus = "BACKLOG";

// No option has this value: cmdk highlights the first one unless one is named.
const NOTHING_HIGHLIGHTED_VALUE = "nothing-highlighted";

type PickerTask = Pick<TaskSummary, "id" | "title" | "status"> &
  Partial<Pick<TaskSummary, "subtaskProgress">>;
type CandidateGroup = { project: TaskSummary["project"]; candidates: TaskSummary[] };

function groupCandidatesByProject(
  candidates: TaskSummary[],
  projectsToPutFirst: TaskSummary["project"][],
  pickedTaskIds: number[],
): CandidateGroup[] {
  const projectsInGroupOrder = [...projectsToPutFirst, ...candidates.map(({ project }) => project)];
  // A map keeps the place where a key was first set.
  const projectsById = new Map(projectsInGroupOrder.map((project) => [project?.id, project]));
  return [...projectsById.values()].map((project) => ({
    project,
    candidates: candidates
      .filter((candidate) => candidate.project?.id === project?.id)
      .filter(
        ({ id }, index) => index < LISTED_CANDIDATE_COUNT_PER_PROJECT || pickedTaskIds.includes(id),
      ),
  }));
}

export function TaskPicker({
  task,
  placeholder,
  canPick,
  sortWithoutQuery = (tasks) => tasks,
  tasksToPutFirst = [],
  isChecked,
  getDisabledReason,
  autoFocus,
  onPick,
  onCreate,
}: {
  task: Pick<TaskSummary, "id" | "project">;
  placeholder: string;
  canPick: (otherTask: TaskSummary) => boolean;
  sortWithoutQuery?: (tasks: TaskSummary[]) => TaskSummary[];
  tasksToPutFirst?: PickerTask[];
  // Makes the picker one that checks several tasks, which Enter would uncheck if one of them were
  // highlighted at the opening.
  isChecked?: (taskId: number) => boolean;
  // A task that cannot be picked is only listed once it is searched for, with the reason.
  getDisabledReason?: (taskId: number) => string | undefined;
  autoFocus?: boolean;
  onPick: (pickedTask: PickerTask) => void;
  onCreate?: (title: string) => void;
}) {
  const { query, trimmedQuery, changeQuery, nameOption, listRef } = useCommandQuery();
  const { activeTasks, haveActiveTasksLoadFailed, searchActiveTasks } = useActiveTasks();
  const projects = useProjects();
  const hasJustPickedRef = useRef(false);
  // A task picked from a search stays listed past the limit of its project, to be unchecked.
  const [pickedTaskIds, setPickedTaskIds] = useState<number[]>([]);
  const referencedTaskId = parseTaskReference(trimmedQuery);
  const namedTaskId = referencedTaskId ?? parseNumber(trimmedQuery);

  function startNextPick() {
    // A checked task stays where it is, and so does the list.
    if (isChecked === undefined || query !== "") {
      changeQuery("");
    }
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
  const firstTasks = trimmedQuery === "" ? tasksToPutFirst : [];
  const firstTaskIds = new Set(firstTasks.map(({ id }) => id));
  const candidates = listTasks().filter(
    (otherTask) =>
      otherTask.id !== task.id &&
      !firstTaskIds.has(otherTask.id) &&
      canPick(otherTask) &&
      (trimmedQuery !== "" || getDisabledReason?.(otherTask.id) === undefined),
  );
  // A reference names a task that exists: it is not the title of a new one.
  const canCreate = onCreate !== undefined && trimmedQuery !== "" && referencedTaskId === null;
  // Enter picks the first option. A typed title also finds the tasks that only share its words: a
  // number alone tells that an existing task is wanted.
  const hasNamedCandidate = candidates[0]?.id === namedTaskId;
  const isCreationFirst = canCreate && !hasNamedCandidate;
  const isCreationLast = canCreate && hasNamedCandidate;

  // Enter keeps a task in its project, unless the number typed names a task of another one.
  function listProjectsToPutFirst(): TaskSummary["project"][] {
    if (hasNamedCandidate) {
      return [];
    }
    return trimmedQuery === "" ? [task.project, null, ...projects] : [task.project];
  }
  // A subtask is created in the project of its parent task.
  function hasCreationItem({ project }: CandidateGroup): boolean {
    return isCreationFirst && project?.id === task.project?.id;
  }
  const listedGroups = groupCandidatesByProject(
    candidates,
    listProjectsToPutFirst(),
    pickedTaskIds,
  ).filter((group) => group.candidates.length > 0 || hasCreationItem(group));
  // The tasks without a project have a heading once there is a project to tell them from.
  const hasProjects = projects.length > 0;

  function renderCandidate(candidate: PickerTask) {
    return (
      <SearchItem
        key={candidate.id}
        optionValue={nameOption(String(candidate.id))}
        start={<TaskReferencePill task={candidate} />}
        title={candidate.title}
        titleClassName={getTaskTitleClassName(candidate.status)}
        isTitleWrapped={isChecked !== undefined}
        disabledReason={getDisabledReason?.(candidate.id)}
        isChecked={isChecked?.(candidate.id)}
        end={<TaskSubtaskProgress subtaskProgress={candidate.subtaskProgress ?? null} />}
        onSelect={() => {
          onPick(candidate);
          setPickedTaskIds([...pickedTaskIds, candidate.id]);
          startNextPick();
        }}
      />
    );
  }

  const creationItem = canCreate && (
    <SearchItem
      optionValue={nameOption("create")}
      start={<NewTaskPill status={NEW_TASK_STATUS} />}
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
      defaultValue={isChecked === undefined ? undefined : NOTHING_HIGHLIGHTED_VALUE}
      style={taskReferencePillWidthStyle([...tasksToPutFirst, ...(activeTasks ?? [])])}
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
        autoFocus={autoFocus}
        value={query}
        onValueChange={changeQuery}
        placeholder={placeholder}
        className="placeholder:text-muted-foreground"
      />
      <CommandList
        ref={listRef}
        className="sticky-group-headings"
        // A click on a task keeps the focus in the field, to type the next one.
        onMouseDown={(event) => event.preventDefault()}
      >
        {haveActiveTasksLoadFailed && (
          <p className="py-6 text-center text-sm text-destructive">{m.tasks_load_failed()}</p>
        )}
        {activeTasks !== undefined && <CommandEmpty>{m.search_no_result()}</CommandEmpty>}
        {firstTasks.length > 0 && <CommandGroup>{firstTasks.map(renderCandidate)}</CommandGroup>}
        {listedGroups.map((group) => (
          <CommandGroup
            key={getProjectValue(group.project?.id ?? null)}
            heading={
              hasProjects && (
                <span className="flex items-center gap-2 [&>svg]:size-4 [&>svg]:shrink-0">
                  <TaskProjectLabel project={group.project} />
                </span>
              )
            }
          >
            {hasCreationItem(group) && creationItem}
            {group.candidates.map(renderCandidate)}
          </CommandGroup>
        ))}
        {isCreationLast && (
          <>
            <CommandSeparator alwaysRender />
            <CommandGroup>{creationItem}</CommandGroup>
          </>
        )}
      </CommandList>
    </Command>
  );
}

export function TaskPickerPopoverContent(
  props: Omit<ComponentProps<typeof PopoverContent>, "className">,
) {
  return (
    <PopoverContent
      collisionPadding={16}
      {...props}
      className="w-96 max-w-[calc(100vw-2rem)] gap-0 p-0"
    />
  );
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
