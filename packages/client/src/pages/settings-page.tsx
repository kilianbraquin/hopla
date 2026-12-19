import { NavLink, Outlet } from "react-router";
import { PageColumn } from "@/components/layout/page";
import { PageHeader, PageTitle } from "@/components/layout/page-header";
import { ClaudeCodeIntegration } from "@/components/settings/settings-claude-code";
import { GithubIntegration } from "@/components/settings/settings-github";
import { JiraIntegration } from "@/components/settings/settings-jira";
import { LanguageSetting } from "@/components/settings/settings-language";
import { TaskSortingSetting } from "@/components/settings/settings-task-sorting";
import { VersionInformation } from "@/components/settings/settings-version";
import { ItemGroup } from "@/components/ui/item";
import { SETTINGS_PAGE, SETTINGS_SECTIONS } from "@/lib/settings-page";

type SettingsSection = (typeof SETTINGS_SECTIONS)[keyof typeof SETTINGS_SECTIONS];

function SectionTab({ section }: { section: SettingsSection }) {
  return (
    <NavLink
      to={section.path}
      className="rounded-t-sm border-b-2 border-transparent pb-2 font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:border-foreground aria-[current=page]:text-foreground"
    >
      {section.title}
    </NavLink>
  );
}

export function SettingsPage() {
  return (
    <PageColumn>
      <PageHeader className="mb-5">
        <PageTitle title={SETTINGS_PAGE.title} icon={SETTINGS_PAGE.icon} />
      </PageHeader>
      <nav aria-label={SETTINGS_PAGE.title} className="mb-5 border-b">
        <div className="-mb-px flex gap-5 overflow-x-auto">
          <SectionTab section={SETTINGS_SECTIONS.general} />
          <SectionTab section={SETTINGS_SECTIONS.codingAgent} />
          <SectionTab section={SETTINGS_SECTIONS.integrations} />
        </div>
      </nav>
      <Outlet />
    </PageColumn>
  );
}

export function GeneralSettings() {
  return (
    <div className="flex flex-col gap-2.5">
      <LanguageSetting />
      <TaskSortingSetting />
      <VersionInformation />
    </div>
  );
}

export function IntegrationSettings() {
  return (
    <ItemGroup className="gap-2.5">
      <ClaudeCodeIntegration />
      <JiraIntegration />
      <GithubIntegration />
    </ItemGroup>
  );
}
