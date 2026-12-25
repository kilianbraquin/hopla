import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { NavCountedEntry } from "@/components/layout/nav-counted-entry";
import { NavGroupHeader } from "@/components/layout/nav-group-header";
import { SortableSidebarMenu } from "@/components/layout/sortable-sidebar-menu";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { ProjectContextMenu } from "@/components/project-context-menu";
import { ProjectIcon } from "@/components/project-icon";
import { SidebarGroup } from "@/components/ui/sidebar";
import { moveProject, type Project } from "@/lib/api";
import { projectsQueryOptions, useProjects } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

function useMoveProject() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ project, position }: { project: Project; position: number }) =>
      moveProject(project.id, position),
    onMutate: async ({ project, position }) => {
      await queryClient.cancelQueries(projectsQueryOptions);
      queryClient.setQueryData(projectsQueryOptions.queryKey, (projects) =>
        projects
          ?.filter((candidate) => candidate.id !== project.id)
          .toSpliced(position, 0, project),
      );
    },
    onError: () => toast.error(m.project_move_failed()),
    onSettled: () => queryClient.invalidateQueries(projectsQueryOptions),
  });
}

export function NavProjects() {
  const { projectId } = useParams();
  const projects = useProjects();
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const moveProject = useMoveProject();

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <NavGroupHeader
        label={m.label_projects()}
        createLabel={m.project_create()}
        onCreate={() => setIsNewProjectOpen(true)}
      />
      <SortableSidebarMenu
        items={projects}
        onMove={(project, position) => moveProject.mutate({ project, position })}
      >
        {(project) => (
          <ProjectContextMenu project={project}>
            <div>
              <NavCountedEntry
                url={`/projects/${project.id}`}
                name={project.name}
                icon={<ProjectIcon project={project} />}
                activeTaskCount={project.activeTaskCount}
                isActive={String(project.id) === projectId}
              />
            </div>
          </ProjectContextMenu>
        )}
      </SortableSidebarMenu>
      <NewProjectDialog open={isNewProjectOpen} onOpenChange={setIsNewProjectOpen} />
    </SidebarGroup>
  );
}
