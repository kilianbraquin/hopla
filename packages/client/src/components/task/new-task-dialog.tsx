import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { Select as SelectPrimitive } from "radix-ui";
import { type ComponentProps, type KeyboardEvent, type RefObject, useRef, useState } from "react";
import { useParams, useSearchParams } from "react-router";
import { toast } from "sonner";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { TaskProjectSelectContent } from "@/components/task/task-project-select";
import { SELECT_TRIGGER_VALUE_LAYOUT_CLASS_NAME } from "@/components/task/task-property-select-trigger";
import { TaskStatusOptions } from "@/components/task/task-status-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectValue,
} from "@/components/ui/select";
import { WrappingTextField } from "@/components/wrapping-text-field";
import { createTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { getProjectValue, parseProjectValue, useProjects } from "@/lib/projects";
import { withSelectedTask } from "@/lib/selected-task";
import {
  ACTIVE_STATUSES,
  type ActiveTaskStatus,
  parseActiveTaskStatus,
  STATUS_LABELS,
} from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

export const NEW_TASK_HOTKEY: HotkeyChord = "Q";

const NEUTRAL_FILL_CLASS_NAME =
  "bg-foreground/10 hover:bg-foreground/15 data-[state=open]:bg-foreground/15";

const STATUS_FILL_CLASS_NAMES: Record<ActiveTaskStatus, string> = {
  BACKLOG: cn(NEUTRAL_FILL_CLASS_NAME, "text-status-backlog"),
  NEXT: "bg-status-next/15 text-status-next hover:bg-status-next/25 data-[state=open]:bg-status-next/25",
  WAITING:
    "bg-status-waiting-background/70 text-status-waiting hover:bg-status-waiting-background data-[state=open]:bg-status-waiting-background",
  IN_PROGRESS:
    "bg-status-in-progress/15 text-status-in-progress hover:bg-status-in-progress/25 data-[state=open]:bg-status-in-progress/25",
};

function isModifiedEnter(event: KeyboardEvent): boolean {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}

const INPUT_METHOD_KEY_CODE = 229;

// The Enter that ends the composition of a character does not submit the form. In Safari, the
// composition is already over by then, and only the code of the key press tells it.
function isEnterOutsideComposition(event: KeyboardEvent): boolean {
  return (
    event.key === "Enter" &&
    !event.nativeEvent.isComposing &&
    event.keyCode !== INPUT_METHOD_KEY_CODE
  );
}

function useShownProjectId(): number | null {
  const projects = useProjects();
  const { projectId } = useParams();
  const shownProject = projects.find((project) => String(project.id) === projectId);
  return shownProject?.id ?? null;
}

// The trigger of shadcn imposes its border and its icon.
function BorderlessSelectTrigger({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        SELECT_TRIGGER_VALUE_LAYOUT_CLASS_NAME,
        "flex h-7 items-center rounded-md px-2.5 text-sm font-medium whitespace-nowrap transition-colors duration-100 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    />
  );
}

function NewTaskForm({
  titleFieldRef,
  save,
  onSaved,
}: {
  titleFieldRef: RefObject<HTMLTextAreaElement | null>;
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
  const [status, setStatus] = useState<ActiveTaskStatus>("BACKLOG");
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
        const isEnterInTitle =
          event.target === titleFieldRef.current && isEnterOutsideComposition(event);
        if (isOutsideSelectList && (isModifiedEnter(event) || isEnterInTitle)) {
          // Runs before the fields, so that neither the title takes a line break nor a select opens its list.
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}
    >
      <DialogTitle className="sr-only">{m.task_create()}</DialogTitle>
      <WrappingTextField
        ref={titleFieldRef}
        label={m.title_field()}
        placeholder={m.title_field()}
        className="max-h-[50svh] overflow-y-auto px-5 pt-5 pb-6 text-xl leading-7 font-semibold"
        value={title}
        onChange={setTitle}
      />
      <div className="flex items-center gap-2 border-t py-3 pr-3 pl-5">
        <Select
          value={status}
          onValueChange={(statusValue) => setStatus(parseActiveTaskStatus(statusValue))}
        >
          <BorderlessSelectTrigger
            aria-label={m.status_edit_current({ status: STATUS_LABELS[status] })}
            className={STATUS_FILL_CLASS_NAMES[status]}
          >
            <SelectValue>{STATUS_LABELS[status]}</SelectValue>
          </BorderlessSelectTrigger>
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
          <BorderlessSelectTrigger
            aria-label={m.project_edit_current({ project: project?.name ?? m.no_project() })}
            className={cn(
              NEUTRAL_FILL_CLASS_NAME,
              "min-w-0 pl-2",
              project === null && "text-muted-foreground",
            )}
          >
            <SelectValue>
              <TaskProjectLabel project={project} />
            </SelectValue>
          </BorderlessSelectTrigger>
          <TaskProjectSelectContent projects={projects} className="max-w-72" />
        </Select>
        <Button type="submit" size="sm" disabled={!canSave} className="ml-auto">
          {m.action_create()}
        </Button>
      </div>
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
  const titleFieldRef = useRef<HTMLTextAreaElement>(null);

  useHotkey(NEW_TASK_HOTKEY, () => onOpenChange(true));

  function closeAndSelectTask(createdTaskId: number) {
    onOpenChange(false);
    setSearchParams((searchParams) => withSelectedTask(searchParams, createdTaskId));
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="block p-0"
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
