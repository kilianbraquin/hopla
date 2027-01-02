import type { CSSProperties } from "react";
import { Outlet, useLocation } from "react-router";
import { AppSidebar } from "@/components/layout/app-sidebar";
import { NewTaskDialog } from "@/components/task/new-task-dialog";
import { PageMessage } from "@/components/layout/page";
import { PageErrorBoundary } from "@/components/layout/page-error-boundary";
import { TitleBar } from "@/components/layout/title-bar";
import { Search } from "@/components/search";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useFailedReadToast } from "@/lib/failed-read";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { useHasSettingsLoadFailed } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

const SIDEBAR_STYLE = { "--sidebar-width": "calc(var(--spacing) * 72)" } as CSSProperties;

// A tooltip only shows once the pointer rests on its trigger, so that the pointer passing over a
// row of buttons does not flash theirs.
const TOOLTIP_DELAY_IN_MILLISECONDS = 600;

export function AppLayout() {
  const newTaskDialog = useForegroundDialog();
  const searchDialog = useForegroundDialog();
  const { pathname } = useLocation();
  const hasSettingsLoadFailed = useHasSettingsLoadFailed();
  useFailedReadToast();

  return (
    // A tooltip that can be hovered stays open over the element next to its own while the pointer goes
    // there through it.
    <TooltipProvider delayDuration={TOOLTIP_DELAY_IN_MILLISECONDS} disableHoverableContent>
      {/* `open` keeps the desktop sidebar expanded: its trigger is hidden from `md`, so the keyboard shortcut of the provider must not collapse it. */}
      {/* The provider holds the height of the viewport, so that the margins of the inset stay inside it. */}
      <SidebarProvider open style={SIDEBAR_STYLE} className="h-svh pt-titlebar">
        <TitleBar />
        <AppSidebar
          onSearchOpen={() => searchDialog.setIsOpen(true)}
          onNewTaskOpen={() => newTaskDialog.setIsOpen(true)}
        />
        <SidebarInset className="min-w-0 overflow-hidden">
          {/* `relative` keeps absolutely positioned descendants (sr-only labels) scrolling with this container instead of stretching the document. */}
          <main className="relative min-h-0 flex-1 overflow-y-auto">
            {/* The key gives a new boundary to every page: the failure of one must not follow to the next. */}
            <PageErrorBoundary key={pathname}>
              {hasSettingsLoadFailed ? (
                <PageMessage className="text-destructive">{m.settings_load_failed()}</PageMessage>
              ) : (
                <Outlet />
              )}
            </PageErrorBoundary>
          </main>
        </SidebarInset>
        <NewTaskDialog open={newTaskDialog.isOpen} onOpenChange={newTaskDialog.setIsOpen} />
        <Search open={searchDialog.isOpen} onOpenChange={searchDialog.setIsOpen} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
