import { useEffect } from "react";
import {
  ConnectionDot,
  ConnectionFailureMessage,
  ConnectionSection,
  ConnectionState,
  type SettingsIntegration,
} from "@/components/settings/settings-integration";
import { LinkActivitySection } from "@/components/settings/settings-link-activity";
import { TaskSuggestionKindsSection } from "@/components/settings/settings-task-suggestion-kinds";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import GithubIcon from "@/icons/brands/github.svg?react";
import type { GithubConnection } from "@/lib/api";
import { useGithubConnection } from "@/lib/github-connection";
import { useInbox } from "@/lib/inbox";
import { listSynchronizationFailures, useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

type ConnectionFailure = Exclude<GithubConnection["status"], "connected">;

const CONNECTION_FAILURES: Record<ConnectionFailure, string> = {
  cliMissing: m.integration_github_connection_cli_missing(),
  signedOut: m.integration_github_connection_signed_out(),
  refused: m.integration_github_connection_refused(),
  unreachable: m.integration_github_unreachable(),
};

function ConnectionSummary({ connection }: { connection: GithubConnection }) {
  if (connection.status !== "connected") {
    return (
      <ConnectionFailureMessage isUnreachable={connection.status === "unreachable"}>
        {CONNECTION_FAILURES[connection.status]}
      </ConnectionFailureMessage>
    );
  }
  return (
    <>
      <ConnectionDot isConnected />
      <span className="flex min-w-0 flex-1 gap-1">
        <span className="min-w-0 truncate">{connection.host}</span>
        <span className="min-w-0 truncate text-muted-foreground">· {connection.login}</span>
      </span>
    </>
  );
}

// GitHub is connected from gh, outside of the client: the connection is only seen to work again when
// it is read, and the inbox would tell the failure until the next synchronization.
function useFailedSynchronizationRetry(connection: GithubConnection | undefined) {
  const { mutate: synchronize } = useSynchronizationMutation();
  const synchronization = useInbox()?.synchronization ?? null;
  const isConnected = connection?.status === "connected";
  const hasSynchronizationFailed =
    listSynchronizationFailures(synchronization, ["github"]).length > 0;

  useEffect(() => {
    if (isConnected && hasSynchronizationFailed) {
      synchronize();
    }
  }, [isConnected, hasSynchronizationFailed, synchronize]);
}

function GithubConnectionOption() {
  const { data: connection, error, isFetching, refetch } = useGithubConnection();
  useFailedSynchronizationRetry(connection);

  const loadFailureMessage = (
    <p className="min-w-0 flex-1 text-destructive">
      {m.integration_github_connection_load_failed()}
    </p>
  );
  if (connection === undefined) {
    return error === null ? <Skeleton className="h-5 w-52" aria-hidden /> : loadFailureMessage;
  }
  const isConnected = connection.status === "connected";

  return (
    <>
      {error === null ? <ConnectionSummary connection={connection} /> : loadFailureMessage}
      {!isConnected && (
        <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>
          {m.integration_github_connection_check()}
        </Button>
      )}
    </>
  );
}

function GithubState() {
  const { data: connection, error, isPending } = useGithubConnection();
  useFailedSynchronizationRetry(connection);
  const isConnected = error === null && connection?.status === "connected";
  const isUnreachable = error === null && connection?.status === "unreachable";
  return (
    <ConnectionState
      isPending={isPending}
      isConnected={isConnected}
      isUnreachable={isUnreachable}
    />
  );
}

function GithubOptions() {
  return (
    <>
      <ConnectionSection>
        <GithubConnectionOption />
      </ConnectionSection>
      <TaskSuggestionKindsSection integrationId="github" />
      <LinkActivitySection
        integrationId="github"
        activityLabels={[
          { activity: "comments", label: m.integration_github_link_activity_comments() },
          { activity: "commits", label: m.integration_github_link_activity_commits() },
          { activity: "failedChecks", label: m.integration_github_link_activity_failed_checks() },
        ]}
      />
    </>
  );
}

export const GITHUB_INTEGRATION: SettingsIntegration = {
  id: "github",
  name: "GitHub",
  summary: m.integration_github_summary(),
  icon: GithubIcon,
  State: GithubState,
  Options: GithubOptions,
};
