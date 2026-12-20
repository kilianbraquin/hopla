import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type KeyboardEvent, useState } from "react";
import { useMatch, useNavigate } from "react-router";
import { toast } from "sonner";
import {
  getProjectValue,
  parseProjectValue,
  TaskProjectLabel,
  TaskProjectOptions,
} from "@/components/task/task-project-controls";
import { TruncatedSelectItem } from "@/components/task/task-project-select";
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
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { createTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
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

function useCurrentProjectId(): number | null {
  const projects = useProjects();
  const projectPageMatch = useMatch("/projects/:projectId");
  const currentProject = projects.find(
    (project) => String(project.id) === projectPageMatch?.params.projectId,
  );
  return currentProject?.id ?? null;
}

type NewTaskFields = { title: string; projectId: number | null };

function NewTaskForm({
  initialProjectId,
  save,
  onSaved,
}: {
  initialProjectId: number | null;
  save: (newTask: NewTaskFields) => Promise<void>;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const projects = useProjects();
  const [projectId, setProjectId] = useState(initialProjectId);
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
          creating.mutate({ title: trimmedTitle, projectId });
        }
      }}
      onKeyDown={(event) => {
        if (isModifiedEnter(event)) {
          // Keeps the title field from submitting the form a second time.
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{m.task_create()}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-2.5">
        <Select
          value={getProjectValue(projectId)}
          onValueChange={(projectValue) => setProjectId(parseProjectValue(projectValue))}
        >
          <SelectTrigger
            aria-label={m.label_project()}
            className={cn("w-full min-w-0", project === null && "text-muted-foreground")}
            onKeyDown={(event) => {
              // Radix opens the list on Enter, modified or not: the form creates the task instead.
              if (isModifiedEnter(event)) {
                event.preventDefault();
              }
            }}
          >
            <SelectValue>
              <TaskProjectLabel project={project} />
            </SelectValue>
          </SelectTrigger>
          <SelectContent className="max-w-72">
            <SelectGroup>
              <TaskProjectOptions
                projects={projects}
                RadioItem={TruncatedSelectItem}
                Separator={SelectSeparator}
              />
            </SelectGroup>
          </SelectContent>
        </Select>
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
  const currentProjectId = useCurrentProjectId();

  useHotkey(NEW_TASK_HOTKEY, () => {
    if (!isAnotherDialogOpen()) {
      onOpenChange(true);
    }
  });

  async function createTaskAndSelectIt({ title, projectId }: NewTaskFields) {
    const createdTaskId = await createTask({
      title,
      status: "TODO",
      projectId: projectId ?? undefined,
    });
    await navigate(selectedTaskPath(createdTaskId, projectId));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}>
        <NewTaskForm
          initialProjectId={currentProjectId}
          save={createTaskAndSelectIt}
          onSaved={() => onOpenChange(false)}
        />
      </DialogContent>
    </Dialog>
  );
}
