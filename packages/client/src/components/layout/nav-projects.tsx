import { IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { SortableSidebarMenu } from "@/components/layout/sortable-sidebar-menu";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { ProjectContextMenu } from "@/components/project-context-menu";
import { ProjectIcon } from "@/components/project-icon";
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenuBadge,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { moveProject, type Project } from "@/lib/api";
import { projectsQueryOptions, useProjects } from "@/lib/projects";
import { taskQueryOptions } from "@/lib/task-query";
import { m } from "@/paraglide/messages.js";

function useIsActiveProject(): (project: Project) => boolean {
  const { projectId, taskId } = useParams();
  const { data: task } = useQuery(taskQueryOptions(taskId));

  return (project) =>
    projectId === undefined ? project.id === task?.project?.id : String(project.id) === projectId;
}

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

export function NavProjects({ onNewTaskOpen }: { onNewTaskOpen: (projectId: number) => void }) {
  const isActiveProject = useIsActiveProject();
  const { setOpenMobile } = useSidebar();
  const projects = useProjects();
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const moveProject = useMoveProject();

  function openNewTask(project: Project) {
    setOpenMobile(false);
    onNewTaskOpen(project.id);
  }

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{m.label_projects()}</SidebarGroupLabel>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* The offset centers the icon under the one of the new task button. */}
          <SidebarGroupAction
            className="right-4"
            aria-label={m.project_create()}
            onClick={() => setIsNewProjectOpen(true)}
          >
            <IconPlus aria-hidden />
          </SidebarGroupAction>
        </TooltipTrigger>
        <TooltipContent side="right">{m.project_create()}</TooltipContent>
      </Tooltip>
      <SortableSidebarMenu
        items={projects}
        onMove={(project, position) => moveProject.mutate({ project, position })}
      >
        {(project) => (
          <ProjectContextMenu project={project} onNewTaskOpen={() => openNewTask(project)}>
            <div>
              <SidebarMenuButton
                asChild
                isActive={isActiveProject(project)}
                className="group-has-data-[sidebar=menu-badge]/menu-item:pr-9"
              >
                <Link to={`/projects/${project.id}`} onClick={() => setOpenMobile(false)}>
                  <ProjectIcon project={project} />
                  <span>{project.name}</span>
                </Link>
              </SidebarMenuButton>
              {project.activeTaskCount > 0 && (
                // The counts end where the icon of the group action does, whatever their number of digits.
                <SidebarMenuBadge className="right-2 justify-end text-muted-foreground">
                  {project.activeTaskCount}
                </SidebarMenuBadge>
              )}
            </div>
          </ProjectContextMenu>
        )}
      </SortableSidebarMenu>
      <NewProjectDialog open={isNewProjectOpen} onOpenChange={setIsNewProjectOpen} />
    </SidebarGroup>
  );
}
