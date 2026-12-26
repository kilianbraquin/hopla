import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type Synchronization, synchronizeInbox } from "@/lib/api";
import { LINK_SERVICES } from "@/lib/link-services";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

const SYNCHRONIZATION_MUTATION_KEY = ["synchronization"];

type SynchronizationFailure = {
  integrationId: SynchronizedIntegrationId;
  isUnreachable: boolean;
  label: string;
};

export function listSynchronizationFailures(
  synchronization: Synchronization | null,
  integrationIds: SynchronizedIntegrationId[],
): SynchronizationFailure[] {
  return integrationIds.flatMap((integrationId) => {
    const status = synchronization?.[integrationId];
    if (status === undefined || status === "synchronized") {
      return [];
    }
    const { name } = LINK_SERVICES[integrationId];
    const isUnreachable = status === "unreachable";
    const label = isUnreachable
      ? m.synchronization_unreachable({ name })
      : m.synchronization_failed({ name });
    return [{ integrationId, isUnreachable, label }];
  });
}

export function useSynchronizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SYNCHRONIZATION_MUTATION_KEY,
    mutationFn: synchronizeInbox,
    // A synchronization reads Jira and GitHub again: what was read from them before is stale too.
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => toast.error(m.integrations_synchronize_failed()),
  });
}

export function useIsSynchronizing(): boolean {
  return useIsMutating({ mutationKey: SYNCHRONIZATION_MUTATION_KEY }) > 0;
}
