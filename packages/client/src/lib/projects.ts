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
