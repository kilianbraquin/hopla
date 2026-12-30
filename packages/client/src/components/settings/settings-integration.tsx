import { IconCloudOff } from "@tabler/icons-react";
import { cn } from "cn";
import { type ComponentType, type ReactNode, type SVGProps, useId } from "react";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import type { IntegrationId } from "@/lib/api";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

export type SettingsIntegration = {
  id: IntegrationId;
  name: string;
  summary: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  State?: ComponentType;
  Options: ComponentType;
  OptionsWhileDisabled?: ComponentType;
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

// Without its switch while the integration is disabled, the row tells what enabling it brings.
export function IntegrationSwitchRow({
  integrationId,
  label,
  detail,
  checked,
  onCheckedChange,
}: {
  integrationId: IntegrationId;
  label: string;
  detail?: string;
  checked: boolean;
  onCheckedChange: () => void;
}) {
  const isIntegrationEnabled = useIsIntegrationEnabled(integrationId);
  const labelId = useId();
  const detailId = useId();

  if (!isIntegrationEnabled) {
    return <p className="px-4 py-3">{label}</p>;
  }
  return (
    <label className="flex items-start justify-between gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        <span id={labelId} className="block">
          {label}
        </span>
        {detail !== undefined && (
          <span id={detailId} className="mt-1 block text-xs text-muted-foreground">
            {detail}
          </span>
        )}
      </span>
      <Switch
        className="mt-px"
        aria-labelledby={labelId}
        aria-describedby={detail === undefined ? undefined : detailId}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </label>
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

export function ConnectionFailureMessage({
  isUnreachable,
  className,
  children,
}: {
  isUnreachable: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "flex min-w-0 flex-1 items-center gap-2.5",
        isUnreachable ? "text-muted-foreground" : "text-destructive",
        className,
      )}
    >
      {isUnreachable ? (
        <IconCloudOff className="size-4 shrink-0" aria-hidden />
      ) : (
        <ConnectionDot isConnected={false} />
      )}
      {children}
    </span>
  );
}

export function ConnectionState({
  isPending,
  isConnected,
  isUnreachable,
}: {
  isPending: boolean;
  isConnected: boolean;
  isUnreachable: boolean;
}) {
  if (isPending) {
    return <Skeleton className="h-4 w-16 shrink-0" aria-hidden />;
  }
  if (isConnected) {
    return <EnabledState />;
  }
  return (
    <ConnectionFailureMessage isUnreachable={isUnreachable} className="flex-none gap-2">
      {isUnreachable ? m.integration_unreachable() : m.integration_not_connected()}
    </ConnectionFailureMessage>
  );
}
