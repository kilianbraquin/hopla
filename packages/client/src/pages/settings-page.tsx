import { NavLink, Outlet } from "react-router";
import { PageColumn } from "@/components/layout/page";
import { PageHeader, PageTitle } from "@/components/layout/page-header";
import { ClaudeCodeIntegration } from "@/components/settings/settings-claude-code";
import { GithubIntegration } from "@/components/settings/settings-github";
import { JiraIntegration } from "@/components/settings/settings-jira";
import { LanguageSetting } from "@/components/settings/settings-language";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { TaskSortingSetting } from "@/components/settings/settings-task-sorting";
import { VersionInformation } from "@/components/settings/settings-version";
import { ItemGroup } from "@/components/ui/item";
import { SETTINGS_PAGE, SETTINGS_TABS } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

export function SettingsPage() {
  return (
    <PageColumn>
      <PageHeader className="mb-5">
        <PageTitle title={SETTINGS_PAGE.title} icon={SETTINGS_PAGE.icon} />
      </PageHeader>
      <nav
        aria-label={SETTINGS_PAGE.title}
        className="-mx-3 mb-5 flex overflow-x-auto p-1 @md/page-column:-mx-3.5 @md/page-column:gap-1"
      >
        {Object.values(SETTINGS_TABS).map((tab) => (
          <NavLink
            key={tab.section}
            to={tab.section}
            className="flex h-8 items-center gap-2 rounded-md px-2 text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-[current=page]:bg-muted aria-[current=page]:text-foreground @md/page-column:px-2.5 [&>svg]:hidden [&>svg]:size-4 @md/page-column:[&>svg]:block"
          >
            {tab.icon}
            {tab.title}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </PageColumn>
  );
}

export function GeneralSettings() {
  return (
    <div className="flex flex-col gap-7">
      <SettingsSection title={m.settings_application()}>
        <SettingsSurface>
          <LanguageSetting />
          <VersionInformation />
        </SettingsSurface>
      </SettingsSection>
      <TaskSortingSetting />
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
