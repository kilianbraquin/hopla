import { NavInbox } from "@/components/layout/nav-inbox";
import { NavPageEntry } from "@/components/layout/nav-page-entry";
import { SidebarGroup, SidebarGroupContent, SidebarMenu } from "@/components/ui/sidebar";
import { ARCHIVE_PAGE } from "@/lib/archive-page";
import { SETTINGS_PAGE } from "@/lib/settings-page";
import { TASKS_PAGE } from "@/lib/tasks-page";

export function NavMain() {
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          <NavInbox />
          <NavPageEntry page={TASKS_PAGE} />
          <NavPageEntry page={ARCHIVE_PAGE} />
          <NavPageEntry page={SETTINGS_PAGE} activePathPattern={`/${SETTINGS_PAGE.section}/*`} />
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
