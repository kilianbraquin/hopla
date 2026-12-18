import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams } from "react-router";
import { toast } from "sonner";
import { PageMessage } from "@/components/layout/page";
import { EditablePageTitle } from "@/components/layout/page-header";
import { ProjectColorPopover } from "@/components/project-color-popover";
import { ProjectDescription } from "@/components/project-description";
import { TaskList } from "@/components/task/task-list";
import { WorkingDirectoryActions } from "@/components/working-directory-actions";
import { type Project, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { projectsQueryOptions } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

function ProjectPageTitle({ project }: { project: Pick<Project, "id" | "name" | "color"> }) {
  const queryClient = useQueryClient();
  const rename = useMutation({
    mutationFn: (name: string) => updateProject(project.id, { name }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_update_failed()),
  });
  return (
    <EditablePageTitle
      title={rename.isPending ? rename.variables : project.name}
      icon={<ProjectColorPopover project={project} />}
      label={m.project_name()}
      onSave={(name) => rename.mutate(name)}
    />
  );
}

export function ProjectPage() {
  const { projectId } = useParams();
  const { data: projects, error } = useQuery(projectsQueryOptions);

  if (error !== null) {
    return <PageMessage className="text-destructive">{m.project_load_failed()}</PageMessage>;
  }
  if (projects === undefined) {
    return null;
  }

  const project = projects.find((candidate) => String(candidate.id) === projectId);
  if (project === undefined) {
    return <PageMessage className="text-muted-foreground">{m.project_not_found()}</PageMessage>;
  }

  return (
    <TaskList
      view="project"
      filters={{ projectId: project.id, archived: false }}
      title={<ProjectPageTitle key={project.id} project={project} />}
      description={<ProjectDescription key={project.id} project={project} />}
      headerActions={<WorkingDirectoryActions projectId={project.id} />}
    />
  );
}
