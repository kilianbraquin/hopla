import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchProjects, type Project } from "@/lib/api";

export const projectsQueryOptions = queryOptions({
  queryKey: ["projects"],
  queryFn: fetchProjects,
});

export function useProjects(): Project[] {
  const { data: projects = [] } = useQuery(projectsQueryOptions);
  return projects;
}

const NO_PROJECT_VALUE = "no-project";

export function getProjectValue(projectId: number | null): string {
  return projectId === null ? NO_PROJECT_VALUE : String(projectId);
}

export function parseProjectValue(projectValue: string): number | null {
  return projectValue === NO_PROJECT_VALUE ? null : Number(projectValue);
}
