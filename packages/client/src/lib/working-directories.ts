import { useMachineRepositories } from "@/lib/machine-repositories";
import { useSettings } from "@/lib/settings";

export function folderName(workingDirectory: string): string {
  return workingDirectory.slice(workingDirectory.lastIndexOf("/") + 1);
}

export function isAbsolutePath(path: string): boolean {
  return path.startsWith("/");
}

export function isPath(text: string): boolean {
  return text.startsWith("/") || text.startsWith("~");
}

export function expandHomeDirectory(path: string, homeDirectory: string): string {
  return path === "~" || path.startsWith("~/") ? `${homeDirectory}${path.slice(1)}` : path;
}

function abbreviateHomeDirectory(path: string, homeDirectory: string): string {
  return path === homeDirectory || path.startsWith(`${homeDirectory}/`)
    ? `~${path.slice(homeDirectory.length)}`
    : path;
}

export function useAbbreviatedPath(path: string): string {
  const homeDirectory = useMachineRepositories().data?.homeDirectory;
  return homeDirectory === undefined ? path : abbreviateHomeDirectory(path, homeDirectory);
}

// A working directory that is a repository of the machine is named by that repository
// (`owner/name` when its remote is known), and any other one by its folder.
export function useWorkingDirectoryName(workingDirectory: string): string {
  const repositories = useMachineRepositories().data?.repositories;
  const repository = repositories?.find((candidate) => candidate.path === workingDirectory);
  return repository?.name ?? folderName(workingDirectory);
}

export function useProjectWorkingDirectories(projectId: number | null): string[] {
  const workingDirectoriesByProjectId = useSettings()?.workingDirectoriesByProjectId;
  if (workingDirectoriesByProjectId === undefined || projectId === null) {
    return [];
  }
  return workingDirectoriesByProjectId[projectId] ?? [];
}
