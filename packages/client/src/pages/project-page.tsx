import { IconFolder, IconPencil, IconTrash } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";
import { PageMessage } from "@/components/layout/page";
import { EditablePageTitle } from "@/components/layout/page-header";
import { MoreActionsMenu } from "@/components/more-actions-menu";
import { ProjectColorPopover } from "@/components/project-color-popover";
import { ProjectDeleteDialog } from "@/components/project-delete-dialog";
import { ProjectDescriptionDialog } from "@/components/project-description-dialog";
import { TaskList } from "@/components/task/task-list";
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { WorkingDirectoriesDialog } from "@/components/working-directories-dialog";
import { type Project, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { projectsQueryOptions } from "@/lib/projects";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

function ProjectPageTitle({
  project,
  onDescriptionEdit,
}: {
  project: Project;
  onDescriptionEdit: () => void;
}) {
  const queryClient = useQueryClient();
  const deletion = useForegroundDialog();
  const workingDirectoriesDialog = useForegroundDialog();
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  const rename = useMutation({
    mutationFn: (name: string) => updateProject(project.id, { name }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_update_failed()),
  });
  return (
    <>
      <EditablePageTitle
        title={rename.isPending ? rename.variables : project.name}
        icon={<ProjectColorPopover project={project} />}
        label={m.project_name()}
        menu={
          <MoreActionsMenu>
            <DropdownMenuItem onSelect={onDescriptionEdit}>
              <IconPencil aria-hidden />
              {project.description === null
                ? m.project_description_request()
                : m.project_description_edit()}
            </DropdownMenuItem>
            {isClaudeCodeEnabled && (
              <DropdownMenuItem onSelect={() => workingDirectoriesDialog.setIsOpen(true)}>
                <IconFolder aria-hidden />
                {m.working_directories_edit()}
              </DropdownMenuItem>
            )}
            <DropdownMenuItem variant="destructive" onSelect={() => deletion.setIsOpen(true)}>
              <IconTrash aria-hidden />
              {m.project_delete()}
            </DropdownMenuItem>
          </MoreActionsMenu>
        }
        onSave={(name) => rename.mutate(name)}
      />
      <WorkingDirectoriesDialog
        project={project}
        open={workingDirectoriesDialog.isOpen}
        onOpenChange={workingDirectoriesDialog.setIsOpen}
      />
      <ProjectDeleteDialog
        project={project}
        open={deletion.isOpen}
        onOpenChange={deletion.setIsOpen}
      />
    </>
  );
}

function ProjectTaskList({ project }: { project: Project }) {
  const descriptionDialog = useForegroundDialog();

  function openDescriptionDialog() {
    descriptionDialog.setIsOpen(true);
  }

  return (
    <>
      <TaskList
        view="project"
        filters={{ projectId: project.id, archived: false }}
        title={
          <ProjectPageTitle
            key={project.id}
            project={project}
            onDescriptionEdit={openDescriptionDialog}
          />
        }
        subtitle={
          project.description === null ? (
            <button
              type="button"
              className="-ml-1.5 block rounded-md px-1.5 py-1 text-left text-sm text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
              onClick={openDescriptionDialog}
            >
              {m.project_description_request()}
            </button>
          ) : undefined
        }
      />
      <ProjectDescriptionDialog
        project={project}
        open={descriptionDialog.isOpen}
        onOpenChange={descriptionDialog.setIsOpen}
      />
    </>
  );
}

export function ProjectPage() {
  const { projectId } = useParams();
  const { data: projects, error } = useQuery(projectsQueryOptions);

  if (projects === undefined) {
    return error === null ? null : (
      <PageMessage className="text-destructive">{m.project_load_failed()}</PageMessage>
    );
  }

  const project = projects.find((candidate) => String(candidate.id) === projectId);
  if (project === undefined) {
    return <PageMessage className="text-muted-foreground">{m.project_not_found()}</PageMessage>;
  }

  return <ProjectTaskList project={project} />;
}
