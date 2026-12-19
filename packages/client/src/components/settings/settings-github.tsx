import { cn } from "cn";
import { InboxSignalsOption } from "@/components/settings/settings-inbox-signals";
import {
  ConnectionFailureIndicator,
  IntegrationCard,
} from "@/components/settings/settings-integration-card";
import { Button } from "@/components/ui/button";
import { ItemFooter } from "@/components/ui/item";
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

function GithubConnectionOption() {
  const { data: connection, error, isFetching, refetch } = useGithubConnection();

  if (error !== null) {
    return (
      <ItemFooter className="border-t pt-3.5">
        <p className="text-destructive">{m.integration_github_connection_load_failed()}</p>
      </ItemFooter>
    );
  }
  if (connection === undefined) {
    return (
      <ItemFooter className="border-t pt-3.5" aria-hidden>
        <Skeleton className="h-8 w-52" />
      </ItemFooter>
    );
  }
  const isConnected = connection.status === "connected";

  return (
    <ItemFooter className="min-w-0 border-t pt-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className={cn(
            "size-2 shrink-0 rounded-full",
            isConnected ? "bg-status-done" : "bg-destructive",
          )}
          aria-hidden
        />
        <ConnectionSummary connection={connection} />
      </div>
      {!isConnected && (
        <Button variant="outline" size="sm" disabled={isFetching} onClick={() => refetch()}>
          {m.integration_github_connection_check()}
        </Button>
      )}
    </ItemFooter>
  );
}

function GithubConnectionFailureIndicator() {
  const { data: connection, error } = useGithubConnection();

  if (error !== null) {
    return <ConnectionFailureIndicator failure={m.integration_github_connection_load_failed()} />;
  }
  if (connection === undefined || connection.status === "connected") {
    return null;
  }
  return <ConnectionFailureIndicator failure={CONNECTION_FAILURES[connection.status]} />;
}

export function GithubIntegration() {
  return (
    <IntegrationCard
      id="github"
      name="GitHub"
      icon={GithubIcon}
      connectionFailureIndicator={<GithubConnectionFailureIndicator />}
    >
      <GithubConnectionOption />
      <InboxSignalsOption integrationId="github" />
    </IntegrationCard>
  );
}
