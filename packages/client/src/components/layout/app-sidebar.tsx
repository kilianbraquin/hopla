import { useQuery } from "@tanstack/react-query";
import { NavMain } from "@/components/layout/nav-main";
import { NavNewTask } from "@/components/layout/nav-new-task";
import { NavProjects } from "@/components/layout/nav-projects";
import { NavSearch } from "@/components/layout/nav-search";
import { NavTags } from "@/components/layout/nav-tags";
import { NewProjectDialog } from "@/components/new-project-dialog";
import { NewTagDialog } from "@/components/new-tag-dialog";
import { Sidebar, SidebarContent, SidebarHeader } from "@/components/ui/sidebar";
import HoplaLogo from "@/icons/hopla-logo.svg?react";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { projectsQueryOptions } from "@/lib/projects";
import { tagsQueryOptions } from "@/lib/tags";

// The projects are listed above the tags: shown before both are loaded, the tags would move as the
// projects arrive.
function useIsNavigationLoaded(): boolean {
  const { isPending: areProjectsPending } = useQuery(projectsQueryOptions);
  const { isPending: areTagsPending } = useQuery(tagsQueryOptions);
  return !areProjectsPending && !areTagsPending;
}

export function AppSidebar({
  onSearchOpen,
  onNewTaskOpen,
}: {
  onSearchOpen: () => void;
  onNewTaskOpen: () => void;
}) {
  const isNavigationLoaded = useIsNavigationLoaded();
  const newProjectDialog = useForegroundDialog();
  const newTagDialog = useForegroundDialog();

  return (
    <>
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
              <NavProjects onNewProjectOpen={() => newProjectDialog.setIsOpen(true)} />
              <NavTags onNewTagOpen={() => newTagDialog.setIsOpen(true)} />
            </>
          )}
        </SidebarContent>
      </Sidebar>
      {/* The sidebar unmounts its content when it closes on a small screen: a dialog inside it would close with it. */}
      <NewProjectDialog open={newProjectDialog.isOpen} onOpenChange={newProjectDialog.setIsOpen} />
      <NewTagDialog open={newTagDialog.isOpen} onOpenChange={newTagDialog.setIsOpen} />
    </>
  );
}
