import { useQuery } from "@tanstack/react-query";
import { NavMain } from "@/components/layout/nav-main";
import { NavNewTask } from "@/components/layout/nav-new-task";
import { NavProjects } from "@/components/layout/nav-projects";
import { NavSearch } from "@/components/layout/nav-search";
import { NavTags } from "@/components/layout/nav-tags";
import { Sidebar, SidebarContent, SidebarHeader } from "@/components/ui/sidebar";
import HoplaLogo from "@/icons/hopla-logo.svg?react";
import { projectsQueryOptions } from "@/lib/projects";
import { useSettings } from "@/lib/settings";
import { tagsQueryOptions } from "@/lib/tags";

// The settings tell whether the inbox has an entry, above the others, and the projects are listed
// above the tags: shown before the three are loaded, the entries would move as each one arrives.
function useIsNavigationLoaded(): boolean {
  const settings = useSettings();
  const { isPending: areProjectsPending } = useQuery(projectsQueryOptions);
  const { isPending: areTagsPending } = useQuery(tagsQueryOptions);
  return settings !== undefined && !areProjectsPending && !areTagsPending;
}

export function AppSidebar({
  onSearchOpen,
  onNewTaskOpen,
  onNewProjectOpen,
  onNewTagOpen,
}: {
  onSearchOpen: () => void;
  onNewTaskOpen: () => void;
  onNewProjectOpen: () => void;
  onNewTagOpen: () => void;
}) {
  const isNavigationLoaded = useIsNavigationLoaded();

  return (
    <Sidebar variant="inset" collapsible="offcanvas">
      {/* The sidebar starts at the top of the window, on a desktop as in its sheet: its content starts below the title bar. */}
      <div className="h-titlebar shrink-0" />
      <SidebarHeader>
        {/* The margin puts the logo above the icons of the menus. */}
        <HoplaLogo role="img" aria-label="Hopla" className="my-2 ml-2 h-7 w-auto self-start" />
        <div className="flex gap-2">
          <NavSearch onSearchOpen={onSearchOpen} />
          <NavNewTask onNewTaskOpen={onNewTaskOpen} />
        </div>
      </SidebarHeader>
      <SidebarContent>
        {isNavigationLoaded && (
          <>
            <NavMain />
            <NavProjects onNewProjectOpen={onNewProjectOpen} />
            <NavTags onNewTagOpen={onNewTagOpen} />
          </>
        )}
      </SidebarContent>
    </Sidebar>
  );
}
