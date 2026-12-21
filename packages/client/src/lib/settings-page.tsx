import { IconAdjustmentsHorizontal, IconPlug, IconRobot, IconSettings } from "@tabler/icons-react";
import ProjectSvg from "@/icons/project.svg?react";
import type { IntegrationId, Project } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export const SETTINGS_PAGE = {
  section: "settings",
  title: m.page_settings(),
  icon: <IconSettings />,
};

export const SETTINGS_TABS = {
  general: {
    section: "general",
    title: m.settings_general(),
    icon: <IconAdjustmentsHorizontal aria-hidden />,
  },
  projects: {
    section: "projects",
    title: m.label_projects(),
    icon: <ProjectSvg aria-hidden />,
  },
  codingAgent: {
    section: "coding-agent",
    title: m.settings_coding_agent(),
    icon: <IconRobot aria-hidden />,
  },
  integrations: {
    section: "integrations",
    title: m.settings_integrations(),
    icon: <IconPlug aria-hidden />,
  },
};

export const SETTINGS_PROJECTS_URL = `/${SETTINGS_PAGE.section}/${SETTINGS_TABS.projects.section}`;

export function projectSettingsUrl(projectId: Project["id"]): string {
  return `${SETTINGS_PROJECTS_URL}/${projectId}`;
}

export const SETTINGS_INTEGRATIONS_URL = `/${SETTINGS_PAGE.section}/${SETTINGS_TABS.integrations.section}`;

export function integrationSettingsUrl(integrationId: IntegrationId): string {
  return `${SETTINGS_INTEGRATIONS_URL}/${integrationId}`;
}
