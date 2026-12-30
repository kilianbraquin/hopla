import {
  notifyManager,
  onlineManager,
  QueryClient,
  QueryClientProvider,
} from "@tanstack/react-query";
import { DismissableLayer } from "radix-ui/internal";
import { BrowserRouter, Navigate, Route, Routes } from "react-router";
import { AppLayout } from "@/components/layout/app-layout";
import { PageMessage } from "@/components/layout/page";
import { CodingAgentSetup } from "@/components/settings/settings-coding-agent";
import {
  IntegrationSettings,
  IntegrationSettingsList,
} from "@/components/settings/settings-integrations";
import { ProjectSettings, ProjectSettingsList } from "@/components/settings/settings-projects";
import { Toaster } from "@/components/ui/sonner";
import { NotFoundError, UnreachableError } from "@/lib/api";
import { ARCHIVE_PAGE } from "@/lib/archive-page";
import { ForegroundDialogProvider } from "@/lib/foreground-dialog";
import { SETTINGS_PAGE, SETTINGS_TABS } from "@/lib/settings-page";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { ArchivePage } from "@/pages/archive-page";
import { ProjectPage } from "@/pages/project-page";
import { GeneralSettings, SettingsPage } from "@/pages/settings-page";
import { TagPage } from "@/pages/tag-page";
import { TaskRedirect } from "@/pages/task-redirect";
import { TasksPage } from "@/pages/tasks-page";
import { m } from "@/paraglide/messages.js";

const REFETCH_INTERVAL_IN_MILLISECONDS = 15_000;

// The backend runs on the machine of the browser: it answers without a network.
const BACKEND_NETWORK_MODE = "always";

// TanStack Query takes a page loaded without a network for an online one, and would not read again
// once the network is back.
onlineManager.setOnline(navigator.onLine);

// TanStack Query tells its changes in a timeout by default, which lets the browser paint before it: a
// field that drops its draft when it starts to save it would show its old value until then.
notifyManager.setScheduler(queueMicrotask);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: BACKEND_NETWORK_MODE,
      // This network mode turns it off, but the backend reads third parties, which need the network.
      refetchOnReconnect: true,
      refetchInterval: REFETCH_INTERVAL_IN_MILLISECONDS,
      // The polling keeps a query fresh: a component that mounts reads it from the cache rather
      // than asking the backend again.
      staleTime: REFETCH_INTERVAL_IN_MILLISECONDS,
      retry: (failureCount, error) =>
        !(error instanceof NotFoundError || error instanceof UnreachableError) && failureCount < 3,
    },
    mutations: { networkMode: BACKEND_NETWORK_MODE },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route
            element={
              <ForegroundDialogProvider>
                <AppLayout />
              </ForegroundDialogProvider>
            }
          >
            <Route index element={<Navigate to={`/${TASKS_PAGE.section}`} replace />} />
            <Route path={TASKS_PAGE.section} element={<TasksPage />} />
            {/* The task suggestions had a page of their own, which a bookmark can still lead to. */}
            <Route path="inbox" element={<Navigate to={`/${TASKS_PAGE.section}`} replace />} />
            <Route path="tasks/:taskId" element={<TaskRedirect />} />
            <Route path={ARCHIVE_PAGE.section} element={<ArchivePage />} />
            <Route path="projects/:projectId" element={<ProjectPage />} />
            <Route path="tags/:tagId" element={<TagPage />} />
            <Route path={SETTINGS_PAGE.section} element={<SettingsPage />}>
              <Route index element={<Navigate to={SETTINGS_TABS.general.section} replace />} />
              <Route path={SETTINGS_TABS.general.section} element={<GeneralSettings />} />
              <Route path={SETTINGS_TABS.projects.section}>
                <Route index element={<ProjectSettingsList />} />
                {/* `projectId` would have the sidebar, the new task dialog and the deletion of a project take it for the page of the project. */}
                <Route path=":settingsProjectId" element={<ProjectSettings />} />
              </Route>
              <Route path={SETTINGS_TABS.codingAgent.section} element={<CodingAgentSetup />} />
              <Route path={SETTINGS_TABS.integrations.section}>
                <Route index element={<IntegrationSettingsList />} />
                <Route path=":integrationId" element={<IntegrationSettings />} />
              </Route>
              <Route path="*" element={<Navigate to={`/${SETTINGS_PAGE.section}`} replace />} />
            </Route>
            <Route
              path="*"
              element={
                <PageMessage className="text-muted-foreground">{m.page_not_found()}</PageMessage>
              }
            />
          </Route>
        </Routes>
      </BrowserRouter>
      {/* A branch is a part of the open dialog, which stays open when a toast is clicked. The click leaves the focus in the dialog, as it would go with the toast. */}
      <DismissableLayer.Branch
        className="pointer-events-auto"
        onMouseDown={(event) => event.preventDefault()}
      >
        <Toaster theme="dark" />
      </DismissableLayer.Branch>
    </QueryClientProvider>
  );
}
