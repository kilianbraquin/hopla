import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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
import { NotFoundError } from "@/lib/api";
import { ARCHIVE_PAGE } from "@/lib/archive-page";
import { INBOX_PAGE } from "@/lib/inbox-page";
import { SETTINGS_PAGE, SETTINGS_TABS } from "@/lib/settings-page";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { ArchivePage } from "@/pages/archive-page";
import { InboxPage } from "@/pages/inbox-page";
import { ProjectPage } from "@/pages/project-page";
import { GeneralSettings, SettingsPage } from "@/pages/settings-page";
import { TagPage } from "@/pages/tag-page";
import { TaskRedirect } from "@/pages/task-redirect";
import { TasksPage } from "@/pages/tasks-page";
import { m } from "@/paraglide/messages.js";

const REFETCH_INTERVAL_IN_MILLISECONDS = 15_000;

// The backend runs on the machine of the browser: it answers without a network, where the default
// mode would hold every request back until the browser is online.
const NETWORK_MODE = "always";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      networkMode: NETWORK_MODE,
      // A page of a third party that could not be read without a network is cached as unavailable:
      // `true` would skip it once the network is back, as it is still fresh.
      refetchOnReconnect: "always",
      refetchInterval: REFETCH_INTERVAL_IN_MILLISECONDS,
      // The polling keeps a query fresh: a component that mounts reads it from the cache rather
      // than asking the backend again.
      staleTime: REFETCH_INTERVAL_IN_MILLISECONDS,
      retry: (failureCount, error) => !(error instanceof NotFoundError) && failureCount < 3,
    },
    mutations: { networkMode: NETWORK_MODE },
  },
});

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <Routes>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to={`/${TASKS_PAGE.section}`} replace />} />
            <Route path={INBOX_PAGE.section} element={<InboxPage />} />
            <Route path={TASKS_PAGE.section} element={<TasksPage />} />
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
      <Toaster theme="dark" />
    </QueryClientProvider>
  );
}
