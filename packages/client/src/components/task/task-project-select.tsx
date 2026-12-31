import { cn } from "cn";
import type { ComponentProps, KeyboardEvent, PointerEvent } from "react";
import {
  TaskProjectLabel,
  TaskProjectOptions,
  useTaskProjectControls,
} from "@/components/task/task-project-controls";
import {
  PROPERTY_SELECT_CONTENT_PROPS,
  TaskPropertySelectTrigger,
} from "@/components/task/task-property-select-trigger";
import {
  type SubtaskProjectChange,
  SubtaskProjectChangeDialog,
} from "@/components/task/task-subtask-project-change-dialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectValue,
} from "@/components/ui/select";
import type { Project, TaskDetails } from "@/lib/api";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { getProjectValue } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

function TruncatedSelectItem(props: ComponentProps<typeof SelectItem>) {
  return <SelectItem {...props} className="*:[span]:last:min-w-0" />;
}

// Radix selects the option on the keydown of Enter without preventing its keypress, which would then
// click the button that a dialog opened by the selection has just focused.
function preventEnterKeyPress(event: KeyboardEvent) {
  if (event.key === "Enter") {
    event.preventDefault();
  }
}

export function TaskProjectSelectContent({
  projects,
  ...contentProps
}: { projects: Project[] } & Omit<ComponentProps<typeof SelectContent>, "children" | "onKeyDown">) {
  return (
    <SelectContent {...contentProps} onKeyDown={preventEnterKeyPress}>
      <SelectGroup>
        <TaskProjectOptions
          projects={projects}
          RadioItem={TruncatedSelectItem}
          Separator={SelectSeparator}
        />
      </SelectGroup>
    </SelectContent>
  );
}

// Radix opens the select on the pointerdown of a mouse without focusing its trigger, and a dialog opened
// by the selection would then give the focus back to what had it before.
function focusTrigger(event: PointerEvent<HTMLButtonElement>) {
  event.currentTarget.focus({ preventScroll: true });
}

function ProjectSelect({
  project,
  projects,
  onProjectChange,
}: {
  project: Pick<Project, "id" | "name" | "color"> | null;
  projects: Project[];
  onProjectChange: (selectedProjectValue: string) => void;
}) {
  return (
    <Select value={getProjectValue(project?.id ?? null)} onValueChange={onProjectChange}>
      <TaskPropertySelectTrigger
        aria-label={m.project_edit_current({ project: project?.name ?? m.no_project() })}
        className={cn(project === null && "text-muted-foreground")}
        onPointerDown={focusTrigger}
      >
        <SelectValue>
          <TaskProjectLabel project={project} />
        </SelectValue>
      </TaskPropertySelectTrigger>
      <TaskProjectSelectContent projects={projects} {...PROPERTY_SELECT_CONTENT_PROPS} />
    </Select>
  );
}

export function TaskProjectSelect({
  task,
}: {
  task: Pick<TaskDetails, "id" | "title" | "project" | "parentTask">;
}) {
  const subtaskProjectChange = useForegroundDialog<SubtaskProjectChange>();
  const { project, projects, changeProject } = useTaskProjectControls(
    task,
    subtaskProjectChange.openFor,
  );
  return (
    <>
      <ProjectSelect project={project} projects={projects} onProjectChange={changeProject} />
      {subtaskProjectChange.subject !== undefined && (
        <SubtaskProjectChangeDialog
          projectChange={subtaskProjectChange.subject}
          open={subtaskProjectChange.isOpen}
          onOpenChange={subtaskProjectChange.setIsOpen}
        />
      )}
    </>
  );
}
