import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchSettings, type IntegrationId, type Settings, updateSettings } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

const settingsQueryOptions = queryOptions({
  queryKey: ["settings"],
  queryFn: fetchSettings,
  // Kept forever, the settings are only missing until they are loaded for the first time.
  gcTime: Infinity,
  // No agent changes the settings: only another tab does, which the refetch on focus covers.
  refetchInterval: false,
});

export function useSettings(): Settings | undefined {
  return useQuery(settingsQueryOptions).data;
}

export function useHasSettingsLoadFailed(): boolean {
  // `isLoadingError` turns false while the settings are read again, which every component that
  // mounts with them does after a failure: the message would come and go.
  const { data: settings, errorUpdateCount } = useQuery(settingsQueryOptions);
  return settings === undefined && errorUpdateCount > 0;
}

export function useIsIntegrationEnabled(integrationId: IntegrationId): boolean {
  return useSettings()?.enabledIntegrations.includes(integrationId) ?? false;
}

export function useUpdateSettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSettings,
    onMutate: async (changedSettings) => {
      await queryClient.cancelQueries(settingsQueryOptions);
      const previousSettings = queryClient.getQueryData(settingsQueryOptions.queryKey);
      queryClient.setQueryData(settingsQueryOptions.queryKey, (settings) =>
        settings === undefined ? undefined : { ...settings, ...changedSettings },
      );
      return { previousSettings };
    },
    onError: (_error, _changedSettings, context) => {
      queryClient.setQueryData(settingsQueryOptions.queryKey, context?.previousSettings);
      toast.error(m.settings_update_failed());
    },
    onSettled: () => {
      // The tasks and the inbox depend on the enabled integrations. The reads are not awaited: they
      // are retried when they fail, and the component would learn of a failed change only then.
      void invalidateDatabaseQueries(queryClient);
    },
  });
}
