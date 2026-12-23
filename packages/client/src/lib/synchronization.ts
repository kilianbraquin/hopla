import { useIsMutating, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { synchronizeInbox } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";
import { m } from "@/paraglide/messages.js";

const SYNCHRONIZATION_MUTATION_KEY = ["synchronization"];

export function useSynchronizationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationKey: SYNCHRONIZATION_MUTATION_KEY,
    mutationFn: synchronizeInbox,
    networkMode: THIRD_PARTY_NETWORK_MODE,
    // A synchronization reads Jira and GitHub again: what was read from them before is stale too.
    onSuccess: () => queryClient.invalidateQueries(),
    onError: () => toast.error(m.integrations_synchronize_failed()),
  });
}

export function useIsSynchronizing(): boolean {
  return useIsMutating({ mutationKey: SYNCHRONIZATION_MUTATION_KEY }) > 0;
}
