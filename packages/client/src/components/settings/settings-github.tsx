import {
  ConnectionDot,
  ConnectionSection,
  ConnectionState,
  type SettingsIntegration,
} from "@/components/settings/settings-integration";
import { SignalKindsSection } from "@/components/settings/settings-signal-kinds";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import GithubIcon from "@/icons/brands/github.svg?react";
import type { GithubConnection } from "@/lib/api";
import { useGithubConnection } from "@/lib/github-connection";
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
      <span className="min-w-0 flex-1 text-destructive">
        {CONNECTION_FAILURES[connection.status]}
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-1 gap-1">
      <span className="min-w-0 truncate">{connection.host}</span>
      <span className="min-w-0 truncate text-muted-foreground">· {connection.login}</span>
    </span>
  );
}

function GithubConnectionSection() {
  const { data: connection, error, isFetching, refetch } = useGithubConnection();

  if (error !== null) {
    return (
      <ConnectionSection>
        <p className="text-destructive">{m.integration_github_connection_load_failed()}</p>
      </ConnectionSection>
    );
  }
  if (connection === undefined) {
    return (
      <ConnectionSection>
        <Skeleton className="h-5 w-52" aria-hidden />
      </ConnectionSection>
    );
  }
  const isConnected = connection.status === "connected";

  return (
    <ConnectionSection>
      <ConnectionDot isConnected={isConnected} />
      <ConnectionSummary connection={connection} />
      {!isConnected && (
        <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>
          {m.integration_github_connection_check()}
        </Button>
      )}
    </ConnectionSection>
  );
}

function GithubState() {
  const { data: connection, error } = useGithubConnection();

  if (error !== null) {
    return <ConnectionState isConnected={false} />;
  }
  return (
    <ConnectionState
      isConnected={connection === undefined ? undefined : connection.status === "connected"}
    />
  );
}

function GithubOptions() {
  return (
    <>
      <GithubConnectionSection />
      <SignalKindsSection integrationId="github" />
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
