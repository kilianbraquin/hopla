import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type KeyboardEvent, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { StatusIcon } from "@/components/status-icon";
import {
  getProjectValue,
  parseProjectValue,
  TaskProjectLabel,
} from "@/components/task/task-project-controls";
import { TaskProjectSelectContent } from "@/components/task/task-project-select";
import {
  OPEN_STATUSES,
  parseTaskStatus,
  TaskStatusOptions,
} from "@/components/task/task-status-controls";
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
import { STATUS_LABELS } from "@/lib/format";
import { useProjects } from "@/lib/projects";
import { selectedTaskPath } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

export const NEW_TASK_HOTKEY: HotkeyChord = "Q";

function isAnotherDialogOpen(): boolean {
  return document.querySelector('[role="dialog"]') !== null;
}

function isModifiedEnter(event: KeyboardEvent): boolean {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}

function useShownProjectId(): number | null {
  const projects = useProjects();
  const { projectId } = useParams();
  const shownProject = projects.find((project) => String(project.id) === projectId);
  return shownProject?.id ?? null;
}

type NewTaskFields = { title: string; status: TaskStatus; projectId: number | null };

function NewTaskForm({
  save,
  onSaved,
}: {
  save: (newTask: NewTaskFields) => Promise<void>;
  onSaved: () => void;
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
    onSuccess: async () => {
      await invalidateDatabaseQueries(queryClient);
      onSaved();
    },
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
          creating.mutate({ title: trimmedTitle, status, projectId });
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
            onValueChange={(selectedStatus) => setStatus(parseTaskStatus(selectedStatus))}
          >
            <SelectTrigger
              aria-label={m.status_edit_current({ status: STATUS_LABELS[status] })}
              className="shrink-0"
            >
              <SelectValue>
                <StatusIcon status={status} />
                {STATUS_LABELS[status]}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <TaskStatusOptions statuses={OPEN_STATUSES} RadioItem={SelectItem} />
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
            <TaskProjectSelectContent projects={projects} />
          </Select>
        </div>
        <Input
          autoFocus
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
  const navigate = useNavigate();

  useHotkey(NEW_TASK_HOTKEY, () => {
    if (!isAnotherDialogOpen()) {
      onOpenChange(true);
    }
  });

  async function createTaskAndSelectIt({ title, status, projectId }: NewTaskFields) {
    const createdTaskId = await createTask({
      title,
      status,
      projectId: projectId ?? undefined,
    });
    await navigate(selectedTaskPath(createdTaskId, projectId));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}>
        <NewTaskForm save={createTaskAndSelectIt} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
