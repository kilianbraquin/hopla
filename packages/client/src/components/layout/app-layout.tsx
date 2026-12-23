import { type CSSProperties, useState } from "react";
import { Outlet, useLocation } from "react-router";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { NewTaskDialog } from "@/components/task/new-task-dialog";
import { PageErrorBoundary } from "@/components/layout/page-error-boundary";
import { Search } from "@/components/search";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";

const SIDEBAR_STYLE = { "--sidebar-width": "calc(var(--spacing) * 72)" } as CSSProperties;

// A tooltip only shows once the pointer rests on its trigger, so that the pointer passing over a
// row of buttons does not flash theirs.
const TOOLTIP_DELAY_IN_MILLISECONDS = 600;

export function AppLayout() {
  const [isNewTaskOpen, setIsNewTaskOpen] = useState(false);
  const [newTaskProjectId, setNewTaskProjectId] = useState<number>();
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const { pathname } = useLocation();

  function openNewTask(projectId?: number) {
    setNewTaskProjectId(projectId);
    setIsNewTaskOpen(true);
  }

  function changeNewTaskOpen(isOpen: boolean) {
    setNewTaskProjectId(undefined);
    setIsNewTaskOpen(isOpen);
  }

  return (
    <TooltipProvider delayDuration={TOOLTIP_DELAY_IN_MILLISECONDS}>
      {/* `open` keeps the desktop sidebar expanded: its trigger is hidden from `md`, so the keyboard shortcut of the provider must not collapse it. */}
      {/* The provider holds the height of the viewport, so that the margins of the inset stay inside it. */}
      <SidebarProvider open style={SIDEBAR_STYLE} className="h-svh pt-titlebar">
        {/* The window is dragged by its title bar, which nothing else is drawn in. */}
        <div className="fixed inset-x-0 top-0 h-titlebar [app-region:drag]" />
        <AppSidebar onSearchOpen={() => setIsSearchOpen(true)} onNewTaskOpen={openNewTask} />
        <SidebarInset className="min-w-0 overflow-hidden">
          {/* `relative` keeps absolutely positioned descendants (sr-only labels) scrolling with this container instead of stretching the document. */}
          <main className="relative min-h-0 flex-1 overflow-y-auto">
            {/* The key gives a new boundary to every page: the failure of one must not follow to the next. */}
            <PageErrorBoundary key={pathname}>
              <Outlet />
            </PageErrorBoundary>
          </main>
        </SidebarInset>
        <NewTaskDialog
          open={isNewTaskOpen}
          onOpenChange={changeNewTaskOpen}
          initialProjectId={newTaskProjectId}
        />
        <Search open={isSearchOpen} onOpenChange={setIsSearchOpen} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
