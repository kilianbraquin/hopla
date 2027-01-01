import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchSettings, type IntegrationId, type Settings, updateSettings } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

const settingsQueryOptions = queryOptions({
  queryKey: ["settings"],
  queryFn: fetchSettings,
  // Kept forever, the settings are only missing until they are loaded for the first time.
  gcTime: Infinity,
});

export function useSettings(): Settings | undefined {
  return useQuery(settingsQueryOptions).data;
}

export function useHasSettingsLoadFailed(): boolean {
  // `isLoadingError` turns false while the settings are read again, which every component that
  // mounts with them does after a failure: the message would come and go.
  const { data: settings, isFetched } = useQuery(settingsQueryOptions);
  return isFetched && settings === undefined;
}

export function useIsIntegrationEnabled(integrationId: IntegrationId): boolean {
  return useSettings()?.enabledIntegrations.includes(integrationId) ?? false;
}

// The cache must hold what the backend stores, which keeps the working directories of the projects
// that a change leaves out.
function applyChangedSettings(settings: Settings, changedSettings: Partial<Settings>): Settings {
  return {
    ...settings,
    ...changedSettings,
    workingDirectoriesByProjectId: {
      ...settings.workingDirectoriesByProjectId,
      ...changedSettings.workingDirectoriesByProjectId,
    },
  };
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  const { mutate: synchronize } = useSynchronizationMutation();
  return useMutation({
    mutationFn: updateSettings,
    onMutate: async (changedSettings) => {
      await queryClient.cancelQueries(settingsQueryOptions);
      const previousSettings = queryClient.getQueryData(settingsQueryOptions.queryKey);
      queryClient.setQueryData(settingsQueryOptions.queryKey, (settings) =>
        settings === undefined ? undefined : applyChangedSettings(settings, changedSettings),
      );
      return previousSettings;
    },
    onSuccess: (_nothing, { enabledIntegrations, listedSubtaskStatuses }) => {
      // The inbox would tell what the last synchronization read before the change, such as a
      // failure fixed since, until the next one.
      if (enabledIntegrations !== undefined) {
        synchronize();
      }
      // No key of a task list holds this setting: the next page to open would first show the rows of
      // the previous one.
      if (listedSubtaskStatuses !== undefined) {
        queryClient.removeQueries({ queryKey: ["tasks"], type: "inactive" });
      }
    },
    onError: (_error, _changedSettings, previousSettings) => {
      queryClient.setQueryData(settingsQueryOptions.queryKey, previousSettings);
      toast.error(m.settings_update_failed());
    },
    onSettled: () => {
      // The inbox depends on the enabled integrations, and the tasks on the listed statuses of the
      // subtasks. The reads are not awaited: they are retried when they fail, and the component would
      // learn of a failed change only then.
      void invalidateDatabaseQueries(queryClient);
    },
  });
}
