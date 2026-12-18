import { useQuery } from "@tanstack/react-query";
import { fetchClaudeCodeSessionInfo } from "@/lib/api";

const SESSION_INFO_FRESHNESS_IN_MILLISECONDS = 60_000;

export function useClaudeCodeSessionInfo(sessionId: string) {
  return useQuery({
    queryKey: ["claude-code-session-info", sessionId],
    queryFn: () => fetchClaudeCodeSessionInfo(sessionId),
    staleTime: SESSION_INFO_FRESHNESS_IN_MILLISECONDS,
    // Each read opens the file of a session: the polling of the other queries would open it
    // every few seconds.
    refetchInterval: false,
    // A session whose read fails is named after its tool, and the backend refuses for good an
    // identifier that is not a UUID: a retry would only keep the skeleton for seconds.
    retry: false,
  });
}
