import { IconSettings } from "@tabler/icons-react";
import { m } from "@/paraglide/messages.js";

export const SETTINGS_PAGE = {
  section: "settings",
  title: m.page_settings(),
  icon: <IconSettings />,
};

export const SETTINGS_SECTIONS = {
  general: {
    path: "general",
    title: m.settings_general(),
  },
  codingAgent: {
    path: "coding-agent",
    title: m.settings_coding_agent(),
  },
  integrations: {
    path: "integrations",
    title: m.settings_integrations(),
  },
};

export const SETTINGS_INTEGRATIONS_URL = `/${SETTINGS_PAGE.section}/${SETTINGS_SECTIONS.integrations.path}`;
