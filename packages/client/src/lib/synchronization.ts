import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { type Synchronization, synchronizeInbox } from "@/lib/api";
import { useInbox } from "@/lib/inbox";
import { LINK_SERVICES } from "@/lib/link-services";
import {
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

const SYNCHRONIZATION_MUTATION_KEY = ["synchronization"];

type SynchronizationFailure = {
  integrationId: SynchronizedIntegrationId;
  isUnreachable: boolean;
  isFixableInSettings: boolean;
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
    // The backend tells a failure it does not expect as `failed`: its log alone tells what to fix.
    const isFixableInSettings = !isUnreachable && status !== "failed";
    return [{ integrationId, isUnreachable, isFixableInSettings, label }];
  });
}

export function useSynchronizationFailures(): SynchronizationFailure[] {
  const synchronization = useInbox()?.synchronization ?? null;
  return listSynchronizationFailures(synchronization, useEnabledSynchronizedIntegrationIds());
}

export function labelSynchronizationFailureWithFix({
  label,
  isFixableInSettings,
}: SynchronizationFailure): string {
  return isFixableInSettings ? `${label} · ${m.synchronization_check_connection()}` : label;
}

export function areAllSynchronized(
  synchronization: Synchronization | null,
  integrationIds: SynchronizedIntegrationId[],
): boolean {
  return integrationIds.every(
    (integrationId) => synchronization?.[integrationId] === "synchronized",
  );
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
