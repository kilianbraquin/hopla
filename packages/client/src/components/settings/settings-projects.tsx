import { useQuery } from "@tanstack/react-query";
import { cn } from "cn";
import { useParams } from "react-router";
import { ProjectDescription } from "@/components/project-descriptions";
import { ProjectIcon } from "@/components/project-icon";
import { SettingsDetailHeader } from "@/components/settings/settings-detail-header";
import {
  SettingsLinkRow,
  SettingsSection,
  SettingsSurface,
} from "@/components/settings/settings-surface";
import { ProjectWorkingDirectories } from "@/components/settings/settings-working-directories";
import type { Project } from "@/lib/api";
import { projectsQueryOptions } from "@/lib/projects";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { projectSettingsUrl, SETTINGS_PROJECTS_URL } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

function ProjectRow({ project }: { project: Project }) {
  return (
    <SettingsLinkRow to={projectSettingsUrl(project.id)}>
      <span className="shrink-0 [&>svg]:size-4">
        <ProjectIcon project={project} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{project.name}</span>
        <span
          className={cn(
            "line-clamp-2 wrap-break-word",
            project.description === null ? "text-muted-foreground/70" : "text-muted-foreground",
          )}
        >
          {project.description ?? m.project_description_none()}
        </span>
      </span>
    </SettingsLinkRow>
  );
}

export function ProjectSettingsList() {
  const { data: projects, error } = useQuery(projectsQueryOptions);

  if (error !== null) {
    return <p className="px-1 text-sm text-destructive">{m.projects_load_failed()}</p>;
  }
  if (projects === undefined) {
    return null;
  }
  if (projects.length === 0) {
    return <p className="px-1 text-sm text-muted-foreground">{m.settings_projects_none()}</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="px-1 text-sm text-muted-foreground">{m.settings_projects_description()}</p>
      <SettingsSurface>
        {projects.map((project) => (
          <ProjectRow key={project.id} project={project} />
        ))}
      </SettingsSurface>
    </div>
  );
}

export function ProjectSettings() {
  const { settingsProjectId } = useParams();
  const { data: projects, error } = useQuery(projectsQueryOptions);
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");

  if (error !== null) {
    return <p className="px-1 text-sm text-destructive">{m.project_load_failed()}</p>;
  }
  if (projects === undefined) {
    return null;
  }

  const project = projects.find((candidate) => String(candidate.id) === settingsProjectId);
  if (project === undefined) {
    return <p className="px-1 text-sm text-muted-foreground">{m.project_not_found()}</p>;
  }

  return (
    <div className="flex flex-col gap-6">
      <SettingsDetailHeader
        backLabel={m.settings_projects_all()}
        backUrl={SETTINGS_PROJECTS_URL}
        icon={<ProjectIcon project={project} />}
        name={project.name}
      />
      <SettingsSection
        title={m.settings_project_description()}
        description={m.settings_project_description_description()}
      >
        <SettingsSurface>
          <div className="grid p-2.5">
            <ProjectDescription project={project} />
          </div>
        </SettingsSurface>
      </SettingsSection>
      {isClaudeCodeEnabled && <ProjectWorkingDirectories projectId={project.id} />}
    </div>
  );
}
