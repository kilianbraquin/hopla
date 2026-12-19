import { IconExternalLink } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type ReactNode, useId, useState } from "react";
import { toast } from "sonner";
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
import { ItemFooter } from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import {
  type JiraConnection,
  type JiraConnectionSaveFailure,
  type JiraConnectionStatus,
  updateJiraConnection,
} from "@/lib/api";
import { jiraConnectionQueryOptions, useJiraConnection } from "@/lib/jira-connection";
import { m } from "@/paraglide/messages.js";

const API_TOKENS_URL = "https://id.atlassian.com/manage-profile/security/api-tokens";

const SAVE_FAILURES: Record<JiraConnectionSaveFailure, string> = {
  refused: m.integration_jira_credentials_refused(),
  unreachable: m.integration_jira_site_unreachable(),
};

export const STORED_CONNECTION_FAILURES: Record<
  Exclude<JiraConnectionStatus, "connected">,
  string
> = {
  apiTokenMissing: m.integration_jira_connection_api_token_missing(),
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
              aria-invalid={failure === "unreachable"}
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
  if (connection === null) {
    return (
      <span className="min-w-0 flex-1 truncate text-muted-foreground">
        {m.integration_jira_connection_none()}
      </span>
    );
  }
  if (connection.status !== "connected") {
    return (
      <span className="min-w-0 flex-1 text-destructive">
        {STORED_CONNECTION_FAILURES[connection.status]}
      </span>
    );
  }
  return (
    <span className="flex min-w-0 flex-1 gap-1">
      <span className="min-w-0 truncate">{connection.site}</span>
      <span className="min-w-0 truncate text-muted-foreground">· {connection.email}</span>
    </span>
  );
}

function connectionDotClassName(connection: JiraConnection | null): string {
  if (connection === null) {
    return "bg-muted-foreground";
  }
  return connection.status === "connected" ? "bg-status-done" : "bg-destructive";
}

export function JiraConnectionOption() {
  const { data: connection, error } = useJiraConnection();
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  if (error !== null) {
    return (
      <ItemFooter className="border-t pt-3.5">
        <p className="text-destructive">{m.integration_jira_connection_load_failed()}</p>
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

  return (
    <ItemFooter className="min-w-0 border-t pt-3.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span
          className={cn("size-2 shrink-0 rounded-full", connectionDotClassName(connection))}
          aria-hidden
        />
        <ConnectionSummary connection={connection} />
      </div>
      <Button
        variant={connection === null ? "default" : "outline"}
        size="sm"
        onClick={() => setIsDialogOpen(true)}
      >
        {connection === null ? m.integration_jira_connection_connect() : m.action_edit()}
      </Button>
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent showCloseButton={false}>
          <ConnectionForm connection={connection} onSaved={() => setIsDialogOpen(false)} />
        </DialogContent>
      </Dialog>
    </ItemFooter>
  );
}
