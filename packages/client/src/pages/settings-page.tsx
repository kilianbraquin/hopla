import type { ReactNode } from "react";
import { PageColumn } from "@/components/layout/page";
import { PageHeader, PageTitle } from "@/components/layout/page-header";
import { ClaudeCodeIntegration } from "@/components/settings/settings-claude-code";
import { CodingAgentSetup } from "@/components/settings/settings-coding-agent";
import { GithubIntegration } from "@/components/settings/settings-github";
import { JiraIntegration } from "@/components/settings/settings-jira";
import { LanguageSetting } from "@/components/settings/settings-language";
import { TaskSortingSetting } from "@/components/settings/settings-task-sorting";
import { VersionInformation } from "@/components/settings/settings-version";
import { ItemGroup } from "@/components/ui/item";
import { SETTINGS_PAGE } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section>
      <header className="mb-3">
        <h2 className="text-base font-semibold">{title}</h2>
        <p className="mt-0.5 text-muted-foreground">{description}</p>
      </header>
      {children}
    </section>
  );
}

export function SettingsPage() {
  return (
    <PageColumn>
      <PageHeader className="mb-6">
        <PageTitle title={SETTINGS_PAGE.title} icon={SETTINGS_PAGE.icon} />
      </PageHeader>
      <div className="flex flex-col gap-10">
        <SettingsSection
          title={m.settings_general()}
          description={m.settings_general_description()}
        >
          <div className="flex flex-col gap-2.5">
            <LanguageSetting />
            <TaskSortingSetting />
            <VersionInformation />
          </div>
        </SettingsSection>
        <SettingsSection
          title={m.settings_coding_agent()}
          description={m.settings_coding_agent_description()}
        >
          <CodingAgentSetup />
        </SettingsSection>
        <SettingsSection
          title={m.settings_integrations()}
          description={m.settings_integrations_description()}
        >
          <ItemGroup className="gap-2.5">
            <ClaudeCodeIntegration />
            <JiraIntegration />
            <GithubIntegration />
          </ItemGroup>
        </SettingsSection>
      </div>
    </PageColumn>
  );
}
