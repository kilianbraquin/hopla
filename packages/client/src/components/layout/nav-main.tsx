import { NavArchive } from "@/components/layout/nav-archive";
import { NavInbox } from "@/components/layout/nav-inbox";
import { NavSettings } from "@/components/layout/nav-settings";
import { NavTasks } from "@/components/layout/nav-tasks";
import { SidebarGroup, SidebarGroupContent, SidebarMenu } from "@/components/ui/sidebar";

export function NavMain() {
  return (
    <SidebarGroup>
      <SidebarGroupContent>
        <SidebarMenu>
          <NavInbox />
          <NavTasks />
          <NavArchive />
          <NavSettings />
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}
