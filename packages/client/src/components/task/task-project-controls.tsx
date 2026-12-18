import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { ComponentType, ReactNode } from "react";
import { toast } from "sonner";
import { NoProjectIcon, ProjectIcon } from "@/components/project-icon";
import { setTaskProject, type Project, type TaskSummary } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useProjects } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

const NO_PROJECT_VALUE = "no-project";

export function getProjectValue(projectId: number | null): string {
  return projectId === null ? NO_PROJECT_VALUE : String(projectId);
}

export function parseProjectValue(projectValue: string): number | null {
  return projectValue === NO_PROJECT_VALUE ? null : Number(projectValue);
}

export function useTaskProjectControls(task: Pick<TaskSummary, "id" | "project">) {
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
    setProject.mutate(parseProjectValue(selectedValue));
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
      <RadioItem value={NO_PROJECT_VALUE}>
        <TaskProjectLabel project={null} />
      </RadioItem>
      {projects.length > 0 && <Separator />}
      {projects.map((project) => (
        <RadioItem key={project.id} value={String(project.id)}>
          <TaskProjectLabel project={project} />
        </RadioItem>
      ))}
    </>
  );
}
