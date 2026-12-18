import { NavMain } from "@/components/layout/nav-main";
import { NavNewTask } from "@/components/layout/nav-new-task";
import { NavProjects } from "@/components/layout/nav-projects";
import { NavSearch } from "@/components/layout/nav-search";
import { NavTags } from "@/components/layout/nav-tags";
import { Sidebar, SidebarContent, SidebarHeader } from "@/components/ui/sidebar";
import HoplaLogo from "@/icons/hopla-logo.svg?react";

export function AppSidebar({
  onSearchOpen,
  onNewTaskOpen,
}: {
  onSearchOpen: () => void;
  onNewTaskOpen: () => void;
}) {
  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      {/* The sidebar starts at the top of the window, on a desktop as in its sheet: its content starts below the title bar. */}
      <div className="h-titlebar shrink-0" />
      <SidebarHeader>
        {/* The margin puts the logo above the icons of the menus. */}
        <HoplaLogo role="img" aria-label="Hopla" className="mt-3 mb-1 ml-2 h-7 w-auto self-start" />
        <div className="flex gap-2">
          <NavSearch onSearchOpen={onSearchOpen} />
          <NavNewTask onNewTaskOpen={onNewTaskOpen} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        <NavMain />
        <NavProjects />
        <NavTags />
      </SidebarContent>
    </Sidebar>
  );
}
