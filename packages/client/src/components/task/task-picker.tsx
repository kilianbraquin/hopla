import { cn } from "cn";
import { type ComponentProps, type ReactNode, useRef } from "react";
import { SearchItem } from "@/components/search-item";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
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
  CommandSeparator,
} from "@/components/ui/command";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Popover, PopoverContent } from "@/components/ui/popover";
import { useActiveTasks } from "@/lib/active-tasks";
import type { TaskStatus, TaskSummary } from "@/lib/api";
import { useCommandQuery } from "@/lib/command-query";
import { restoreFocus } from "@/lib/dialog-focus";
import { getProjectValue, useProjects } from "@/lib/projects";
import { parseNumber, parseTaskReference } from "@/lib/task-reference";
import { m } from "@/paraglide/messages.js";

const LISTED_CANDIDATE_COUNT_PER_PROJECT = 20;
const NEW_TASK_STATUS: TaskStatus = "BACKLOG";

// The group hides its overflow by default, which its heading would stick to instead of the list.
const STICKY_HEADING_CLASS_NAME =
  "overflow-visible **:[[cmdk-group-heading]]:sticky **:[[cmdk-group-heading]]:top-0 **:[[cmdk-group-heading]]:z-10 **:[[cmdk-group-heading]]:bg-popover";

type CandidateGroup = { project: TaskSummary["project"]; candidates: TaskSummary[] };

function groupCandidatesByProject(
  candidates: TaskSummary[],
  leadingProjects: TaskSummary["project"][],
): CandidateGroup[] {
  const projectsInGroupOrder = [...leadingProjects, ...candidates.map(({ project }) => project)];
  // A map keeps the place where a key was first set.
  const projectsById = new Map(projectsInGroupOrder.map((project) => [project?.id, project]));
  return [...projectsById.values()]
    .map((project) => ({
      project,
      candidates: candidates
        .filter((candidate) => candidate.project?.id === project?.id)
        .slice(0, LISTED_CANDIDATE_COUNT_PER_PROJECT),
    }))
    .filter((group) => group.candidates.length > 0);
}

export function TaskPicker({
  task,
  placeholder,
  canPick,
  sortWithoutQuery = (tasks) => tasks,
  onPick,
  onCreate,
}: {
  task: Pick<TaskSummary, "id" | "project">;
  placeholder: string;
  canPick: (otherTask: TaskSummary) => boolean;
  sortWithoutQuery?: (tasks: TaskSummary[]) => TaskSummary[];
  onPick: (pickedTaskId: number) => void;
  onCreate?: (newTask: Pick<TaskSummary, "title" | "status">) => void;
}) {
  const { query, trimmedQuery, changeQuery, nameOption, listRef } = useCommandQuery();
  const { activeTasks, haveActiveTasksLoadFailed, searchActiveTasks } = useActiveTasks();
  const projects = useProjects();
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
  const candidates = listTasks().filter(
    (otherTask) => otherTask.id !== task.id && canPick(otherTask),
  );
  // A reference names a task that exists: it is not the title of a new one.
  const canCreate = onCreate !== undefined && trimmedQuery !== "" && referencedTaskId === null;
  // Enter picks the first option. A typed title also finds the tasks that only share its words: a
  // number alone tells that an existing task is wanted.
  const hasNamedCandidate = candidates[0]?.id === namedTaskId;
  const isCreationFirst = canCreate && !hasNamedCandidate;
  const isCreationLast = canCreate && hasNamedCandidate;

  // Enter keeps a task in its project, unless the number typed names a task of another one.
  function listLeadingProjects(): TaskSummary["project"][] {
    if (hasNamedCandidate) {
      return [];
    }
    return trimmedQuery === "" ? [task.project, null, ...projects] : [task.project];
  }
  const candidateGroups = groupCandidatesByProject(candidates, listLeadingProjects());
  const [firstGroup] = candidateGroups;
  // The project of the task has a heading only below another group, which its tasks would seem to
  // belong to.
  const groupWithoutHeading = firstGroup?.project?.id === task.project?.id ? firstGroup : undefined;
  const groupsWithHeading = candidateGroups.filter((group) => group !== groupWithoutHeading);

  function renderCandidate(candidate: TaskSummary) {
    return (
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
    );
  }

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
        // The arrow up stops an option below the heading that sticks to the top of the list.
        className={cn(groupsWithHeading.length > 0 && "scroll-pt-8")}
        // A click on a task keeps the focus in the field, to type the next one.
        onMouseDown={(event) => event.preventDefault()}
      >
        {haveActiveTasksLoadFailed && (
          <p className="py-6 text-center text-sm text-destructive">{m.tasks_load_failed()}</p>
        )}
        {activeTasks !== undefined && <CommandEmpty>{m.search_no_result()}</CommandEmpty>}
        {(isCreationFirst || groupWithoutHeading !== undefined) && (
          <CommandGroup>
            {isCreationFirst && creationItem}
            {groupWithoutHeading?.candidates.map(renderCandidate)}
          </CommandGroup>
        )}
        {groupsWithHeading.map((group) => (
          <CommandGroup
            key={getProjectValue(group.project?.id ?? null)}
            heading={
              <span className="flex items-center gap-2 [&>svg]:size-4 [&>svg]:shrink-0">
                <TaskProjectLabel project={group.project} />
              </span>
            }
            className={STICKY_HEADING_CLASS_NAME}
          >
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
