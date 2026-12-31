import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type KeyboardEvent, type RefObject, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { TaskProjectSelectContent } from "@/components/task/task-project-select";
import { TaskStatusPill } from "@/components/task/task-pill";
import { TaskStatusOptions } from "@/components/task/task-status-controls";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTask, type TaskStatus } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { getProjectValue, parseProjectValue, useProjects } from "@/lib/projects";
import { withSelectedTask } from "@/lib/selected-task";
import { ACTIVE_STATUSES, parseTaskStatus, STATUS_LABELS } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

export const NEW_TASK_HOTKEY: HotkeyChord = "Q";

function isModifiedEnter(event: KeyboardEvent): boolean {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}

function useShownProjectId(): number | null {
  const projects = useProjects();
  const { projectId } = useParams();
  const shownProject = projects.find((project) => String(project.id) === projectId);
  return shownProject?.id ?? null;
}

function NewTaskForm({
  titleFieldRef,
  save,
  onSaved,
}: {
  titleFieldRef: RefObject<HTMLInputElement | null>;
  save: typeof createTask;
  onSaved: (createdTaskId: number) => void;
}) {
  const queryClient = useQueryClient();
  const projects = useProjects();
  const shownProjectId = useShownProjectId();
  // Undefined until the user chooses a project, so that the project of the page applies once the
  // projects are loaded.
  const [chosenProjectId, setChosenProjectId] = useState<number | null>();
  const projectId = chosenProjectId === undefined ? shownProjectId : chosenProjectId;
  const [status, setStatus] = useState<TaskStatus>("BACKLOG");
  const [title, setTitle] = useState("");
  const creating = useMutation({
    mutationFn: save,
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.task_create_failed()),
  });
  const project = projects.find((candidate) => candidate.id === projectId) ?? null;
  const trimmedTitle = title.trim();
  const canSave = trimmedTitle !== "" && !creating.isPending;

  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) {
          creating.mutate(
            { title: trimmedTitle, status, projectId: projectId ?? undefined },
            // Not called once the closed dialog is unmounted, unlike the callbacks of the mutation itself.
            { onSuccess: onSaved },
          );
        }
      }}
      onKeyDownCapture={(event) => {
        // The list of a select is in a portal, whose key presses React still passes through the
        // form: Enter there chooses the highlighted option.
        const isOutsideSelectList =
          event.target instanceof Node && event.currentTarget.contains(event.target);
        if (isOutsideSelectList && isModifiedEnter(event)) {
          // Runs before the fields, so that neither the title submits the form a second time nor
          // a select opens its list.
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{m.task_create()}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-2.5">
        <div className="flex gap-2.5">
          <Select
            value={status}
            onValueChange={(statusValue) => setStatus(parseTaskStatus(statusValue))}
          >
            <SelectTrigger
              aria-label={m.status_edit_current({ status: STATUS_LABELS[status] })}
              className="shrink-0"
            >
              <SelectValue>
                <TaskStatusPill status={status} />
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <TaskStatusOptions statuses={ACTIVE_STATUSES} RadioItem={SelectItem} />
              </SelectGroup>
            </SelectContent>
          </Select>
          <Select
            value={getProjectValue(projectId)}
            onValueChange={(projectValue) => setChosenProjectId(parseProjectValue(projectValue))}
          >
            <SelectTrigger
              aria-label={m.project_edit_current({ project: project?.name ?? m.no_project() })}
              className={cn("min-w-0 flex-1", project === null && "text-muted-foreground")}
            >
              <SelectValue>
                <TaskProjectLabel project={project} />
              </SelectValue>
            </SelectTrigger>
            <TaskProjectSelectContent projects={projects} className="max-w-72" />
          </Select>
        </div>
        <Input
          ref={titleFieldRef}
          autoComplete="off"
          aria-label={m.title_field()}
          placeholder={m.title_field()}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {m.action_cancel()}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!canSave}>
          {m.action_create()}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function NewTaskDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [, setSearchParams] = useSearchParams();
  const titleFieldRef = useRef<HTMLInputElement>(null);

  useHotkey(NEW_TASK_HOTKEY, () => onOpenChange(true));

  function closeAndSelectTask(createdTaskId: number) {
    onOpenChange(false);
    setSearchParams((searchParams) => withSelectedTask(searchParams, createdTaskId));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        // Over the dialog of a task, `autoFocus` comes too early: that dialog still holds the focus and takes it back.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          titleFieldRef.current?.focus();
        }}
        onCloseAutoFocus={restoreFocus}
      >
        <NewTaskForm titleFieldRef={titleFieldRef} save={createTask} onSaved={closeAndSelectTask} />
      </DialogContent>
    </Dialog>
  );
}
