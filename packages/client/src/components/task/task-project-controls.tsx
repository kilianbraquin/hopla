import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { NoProjectIcon, ProjectIcon } from "@/components/project-icon";
import type { SubtaskProjectChange } from "@/components/task/task-subtask-project-change-dialog";
import { setTaskProject, type Project, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { getProjectValue, parseProjectValue, useProjects } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

export function useTaskProjectControls(
  task: Pick<TaskSummary, "id" | "title" | "project" | "parentTask">,
  onSubtaskProjectChange: (projectChange: SubtaskProjectChange) => void,
) {
  const queryClient = useQueryClient();
  const projects = useProjects();
  const setProject = useMutation({
    mutationFn: (projectId: number | null) => setTaskProject(task.id, projectId),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_edit_failed()),
  });
  const projectId = setProject.isPending ? setProject.variables : (task.project?.id ?? null);
  const project =
    projectId === null
      ? null
      : (projects.find((candidate) => candidate.id === projectId) ?? task.project);

  function changeProject(selectedValue: string) {
    const selectedProjectId = parseProjectValue(selectedValue);
    if (task.parentTask === null) {
      setProject.mutate(selectedProjectId);
    } else if (selectedProjectId !== projectId) {
      onSubtaskProjectChange({
        subtask: task,
        parentTask: task.parentTask,
        projectId: selectedProjectId,
      });
    }
  }

  return {
    project,
    projects,
    projectValue: getProjectValue(projectId),
    changeProject,
  };
}

export function TaskProjectLabel({ project }: { project: Pick<Project, "name" | "color"> | null }) {
  return (
    <>
      {project === null ? <NoProjectIcon /> : <ProjectIcon project={project} />}
      <span className="min-w-0 truncate">{project?.name ?? m.no_project()}</span>
    </>
  );
}

export function TaskProjectOptions({
  projects,
  RadioItem,
  Separator,
}: {
  projects: Project[];
  RadioItem: ComponentType<{ value: string; children: ReactNode }>;
  Separator: ComponentType;
}) {
  return (
    <>
      <RadioItem value={getProjectValue(null)}>
        <TaskProjectLabel project={null} />
      </RadioItem>
      {projects.length > 0 && <Separator />}
      {projects.map((project) => (
        <RadioItem key={project.id} value={getProjectValue(project.id)}>
          <TaskProjectLabel project={project} />
        </RadioItem>
      ))}
    </>
  );
}
