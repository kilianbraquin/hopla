import { IconExternalLink } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";
import {
  ConnectionDot,
  ConnectionFailureMessage,
} from "@/components/settings/settings-integration";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type JiraConnection,
  type JiraConnectionSaveFailure,
  type JiraConnectionStatus,
  updateJiraConnection,
} from "@/lib/api";
import { restoreFocus } from "@/lib/dialog-focus";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { jiraConnectionQueryOptions, useJiraConnection } from "@/lib/jira-connection";
import { useSynchronizationMutation } from "@/lib/synchronization";
import { m } from "@/paraglide/messages.js";

const API_TOKENS_URL = "https://id.atlassian.com/manage-profile/security/api-tokens";

const SAVE_FAILURES: Record<JiraConnectionSaveFailure, string> = {
  notFound: m.integration_jira_site_not_found(),
  refused: m.integration_jira_credentials_refused(),
  unreachable: m.integration_jira_site_unreachable(),
};

const STORED_CONNECTION_FAILURES: Record<Exclude<JiraConnectionStatus, "connected">, string> = {
  apiTokenMissing: m.integration_jira_connection_api_token_missing(),
  notFound: m.integration_jira_site_not_found(),
  refused: m.integration_jira_connection_refused(),
  unreachable: m.integration_jira_site_unreachable(),
};

// A site is pasted from the address bar as often as it is typed.
function hostOfSite(site: string): string {
  return site
    .trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/.*$/, "");
}

function Field({ label, children }: { label: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-muted-foreground">
        {label}
      </label>
      {children(id)}
    </div>
  );
}

function ConnectionForm({
  connection,
  onSaved,
}: {
  connection: JiraConnection | null;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const { mutate: synchronize } = useSynchronizationMutation();
  const [site, setSite] = useState(connection?.site ?? "");
  const [email, setEmail] = useState(connection?.email ?? "");
  const [apiToken, setApiToken] = useState("");
  const saving = useMutation({
    mutationFn: updateJiraConnection,
    onSuccess: (status, savedConnection) => {
      if (status === "connected") {
        const { site, email } = savedConnection;
        queryClient.setQueryData<JiraConnection>(jiraConnectionQueryOptions.queryKey, {
          site,
          email,
          status,
        });
        synchronize();
        onSaved();
      }
    },
    onError: () => toast.error(m.integration_jira_connection_save_failed()),
  });
  const failure = saving.data === "connected" ? undefined : saving.data;
  const isEditing = connection !== null;
  const trimmedToken = apiToken.trim();
  const canSave =
    site.trim() !== "" && email.trim() !== "" && trimmedToken !== "" && !saving.isPending;

  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) {
          saving.mutate({
            site: hostOfSite(site),
            email: email.trim(),
            apiToken: trimmedToken,
          });
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>
          {isEditing
            ? m.integration_jira_connection_edit_title()
            : m.integration_jira_connection_connect_title()}
        </DialogTitle>
        <DialogDescription>{m.integration_jira_connection_description()}</DialogDescription>
      </DialogHeader>
      <div className="grid gap-4">
        <Field label={m.integration_jira_site()}>
          {(id) => (
            <Input
              id={id}
              placeholder={m.integration_jira_site_placeholder()}
              aria-invalid={failure === "notFound" || failure === "unreachable"}
              value={site}
              onChange={(event) => setSite(event.target.value)}
            />
          )}
        </Field>
        <Field label={m.integration_jira_email()}>
          {(id) => (
            <Input
              id={id}
              type="email"
              placeholder={m.integration_jira_email_placeholder()}
              aria-invalid={failure === "refused"}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          )}
        </Field>
        <Field label={m.integration_jira_api_token()}>
          {(id) => (
            <>
              <Input
                id={id}
                type="password"
                autoComplete="off"
                aria-invalid={failure === "refused"}
                value={apiToken}
                onChange={(event) => setApiToken(event.target.value)}
              />
              <a
                href={API_TOKENS_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 justify-self-start text-xs text-muted-foreground underline underline-offset-3 hover:text-foreground"
              >
                {m.integration_jira_api_token_create()}
                <IconExternalLink className="size-3" aria-hidden />
              </a>
              <p className="text-xs text-muted-foreground">
                {m.integration_jira_api_token_scopes()}
              </p>
            </>
          )}
        </Field>
        {failure !== undefined && (
          <p className="text-destructive" role="alert">
            {SAVE_FAILURES[failure]}
          </p>
        )}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {m.action_cancel()}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!canSave}>
          {isEditing ? m.action_save() : m.integration_jira_connection_connect()}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ConnectionSummary({ connection }: { connection: JiraConnection | null }) {
  if (connection?.status !== "connected") {
    return (
      <ConnectionFailureMessage isUnreachable={connection?.status === "unreachable"}>
        {connection === null
          ? m.integration_not_connected()
          : STORED_CONNECTION_FAILURES[connection.status]}
      </ConnectionFailureMessage>
    );
  }
  return (
    <>
      <ConnectionDot isConnected />
      <span className="flex min-w-0 flex-1 gap-1">
        <span className="min-w-0 truncate">{connection.site}</span>
        <span className="min-w-0 truncate text-muted-foreground">· {connection.email}</span>
      </span>
    </>
  );
}

export function JiraConnectionOption() {
  const { data: connection, error } = useJiraConnection();
  const connectionDialog = useForegroundDialog();

  const loadFailureMessage = (
    <p className="min-w-0 flex-1 text-destructive">{m.integration_jira_connection_load_failed()}</p>
  );
  if (connection === undefined) {
    return error === null ? <Skeleton className="h-5 w-52" aria-hidden /> : loadFailureMessage;
  }

  return (
    <>
      {error === null ? <ConnectionSummary connection={connection} /> : loadFailureMessage}
      <Button
        variant={connection === null ? "default" : "outline"}
        size="sm"
        onClick={() => connectionDialog.setIsOpen(true)}
      >
        {connection === null ? m.integration_jira_connection_connect() : m.action_edit()}
      </Button>
      <Dialog open={connectionDialog.isOpen} onOpenChange={connectionDialog.setIsOpen}>
        <DialogContent showCloseButton={false} onCloseAutoFocus={restoreFocus}>
          <ConnectionForm
            connection={connection}
            onSaved={() => connectionDialog.setIsOpen(false)}
          />
        </DialogContent>
      </Dialog>
    </>
  );
}
