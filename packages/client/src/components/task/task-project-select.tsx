import { cn } from "cn";
import type { ComponentProps, KeyboardEvent } from "react";
import {
  TaskProjectLabel,
  TaskProjectOptions,
  useTaskProjectControls,
} from "@/components/task/task-project-controls";
import { TaskPropertySelectTrigger } from "@/components/task/task-property-select-trigger";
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
import { useDialogSubject } from "@/lib/dialog-subject";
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

export function TaskProjectSelectContent({ projects }: { projects: Project[] }) {
  return (
    <SelectContent className="max-w-72" onKeyDown={preventEnterKeyPress}>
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
      >
        <SelectValue>
          <TaskProjectLabel project={project} />
        </SelectValue>
      </TaskPropertySelectTrigger>
      <TaskProjectSelectContent projects={projects} />
    </Select>
  );
}

export function TaskProjectSelect({
  task,
}: {
  task: Pick<TaskDetails, "id" | "title" | "project" | "parentTask">;
}) {
  const subtaskProjectChange = useDialogSubject<SubtaskProjectChange>();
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
