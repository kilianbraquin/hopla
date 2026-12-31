import { useEffect, useState } from "react";
import { NavLink, Outlet } from "react-router";
import { PageColumn } from "@/components/layout/page";
import { PageHeader, PageTitle } from "@/components/layout/page-header";
import { LanguageSetting } from "@/components/settings/settings-language";
import { ListedSubtasksSetting } from "@/components/settings/settings-listed-subtasks";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { TaskSortingSetting } from "@/components/settings/settings-task-sorting";
import { VersionInformation } from "@/components/settings/settings-version";
import { SelectedTaskDialog } from "@/components/task/task-dialog";
import { SETTINGS_PAGE, SETTINGS_TABS } from "@/lib/settings-page";
import { useVersions } from "@/lib/version";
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
      <SelectedTaskDialog />
    </PageColumn>
  );
}

// GitHub can take up to ten seconds to tell that it is out of reach.
const LONGEST_WAIT_IN_MILLISECONDS = 1000;

function useIsLongestWaitOver(): boolean {
  const [isLongestWaitOver, setIsLongestWaitOver] = useState(false);

  useEffect(() => {
    const wait = setTimeout(() => setIsLongestWaitOver(true), LONGEST_WAIT_IN_MILLISECONDS);
    return () => clearTimeout(wait);
  }, []);

  return isLongestWaitOver;
}

export function GeneralSettings() {
  const versions = useVersions();
  const isLongestWaitOver = useIsLongestWaitOver();

  // The version stands first and takes more room for an update: shown before it is known, it would
  // push the other settings down.
  if (versions.isFirstReadPending && !isLongestWaitOver) {
    return null;
  }
  return (
    <div className="flex flex-col gap-7">
      <VersionInformation versions={versions} />
      <SettingsSection title={m.settings_application()}>
        <SettingsSurface>
          <LanguageSetting />
        </SettingsSurface>
      </SettingsSection>
      <TaskSortingSetting />
      <ListedSubtasksSetting />
    </div>
  );
}
