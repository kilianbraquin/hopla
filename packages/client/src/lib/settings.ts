import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchSettings, type IntegrationId, type Settings, updateSettings } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

const settingsQueryOptions = queryOptions({
  queryKey: ["settings"],
  queryFn: fetchSettings,
  // Kept forever, the settings are only missing until they are loaded for the first time.
  gcTime: Infinity,
  // No agent changes the settings: only another tab does, which the refetch on focus covers.
  refetchInterval: false,
  throwOnError: (_error, query) => query.state.data === undefined,
});

export function useSettings(): Settings | undefined {
  return useQuery(settingsQueryOptions).data;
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
      queryClient.setQueryData(settingsQueryOptions.queryKey, (settings) =>
        settings === undefined ? undefined : { ...settings, ...changedSettings },
      );
    },
    onError: () => toast.error(m.settings_update_failed()),
    onSettled: () => queryClient.invalidateQueries(settingsQueryOptions),
  });
}
