import { cn } from "cn";
import type { ComponentProps } from "react";
import {
  TaskProjectLabel,
  TaskProjectOptions,
  useTaskProjectControls,
} from "@/components/task/task-project-controls";
import { TaskPropertySelectTrigger } from "@/components/task/task-property-select-trigger";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectValue,
} from "@/components/ui/select";
import type { Project, TaskDetails } from "@/lib/api";
import { getProjectValue } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

function TruncatedSelectItem(props: ComponentProps<typeof SelectItem>) {
  return <SelectItem {...props} className="*:[span]:last:min-w-0" />;
}

export function TaskProjectSelectContent({ projects }: { projects: Project[] }) {
  return (
    <SelectContent className="max-w-72">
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

export function TaskProjectSelect({ task }: { task: Pick<TaskDetails, "id" | "project"> }) {
  const { project, projects, changeProject } = useTaskProjectControls(task);
  return <ProjectSelect project={project} projects={projects} onProjectChange={changeProject} />;
}
