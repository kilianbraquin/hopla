import { cn } from "cn";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { Skeleton } from "@/components/ui/skeleton";
import type { GithubConnection, IntegrationId, JiraConnection } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export type SettingsIntegration = {
  id: IntegrationId;
  name: string;
  summary: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  State?: ComponentType;
  Options: ComponentType;
};

export function ConnectionDot({ isConnected }: { isConnected: boolean }) {
  return (
    <span
      className={cn(
        "size-2 shrink-0 rounded-full",
        isConnected ? "bg-status-done" : "bg-destructive",
      )}
      aria-hidden
    />
  );
}

export function ConnectionSection({ children }: { children: ReactNode }) {
  return (
    <SettingsSection title={m.integration_connection()}>
      <SettingsSurface>
        <div className="flex min-h-13 items-center gap-2.5 px-4 py-2.5">{children}</div>
      </SettingsSurface>
    </SettingsSection>
  );
}

export function EnabledState() {
  return (
    <span className="flex shrink-0 items-center gap-2 text-muted-foreground">
      <ConnectionDot isConnected />
      {m.integration_enabled()}
    </span>
  );
}

export function ConnectionState({
  connection,
  error,
}: {
  connection: JiraConnection | GithubConnection | null | undefined;
  error: Error | null;
}) {
  if (error === null && connection === undefined) {
    return <Skeleton className="h-4 w-16 shrink-0" aria-hidden />;
  }
  if (error === null && connection?.status === "connected") {
    return <EnabledState />;
  }
  return (
    <span className="flex shrink-0 items-center gap-2 text-destructive">
      <ConnectionDot isConnected={false} />
      {m.integration_not_connected()}
    </span>
  );
}
