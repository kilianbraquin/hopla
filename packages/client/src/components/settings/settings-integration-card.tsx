import { IconChevronDown } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { Button } from "@/components/ui/button";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { IntegrationId } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { SETTINGS_INTEGRATIONS_URL, integrationSettingsUrl } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

export function ConnectionFailureIndicator() {
  const label = m.integration_connection_failed();
  return (
    <span
      className="size-2 shrink-0 rounded-full bg-destructive"
      role="img"
      aria-label={label}
      title={label}
    />
  );
}

export function IntegrationCard({
  id,
  name,
  icon: Icon,
  iconClassName,
  connectionFailureIndicator,
  children,
}: {
  id: IntegrationId;
  name: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  connectionFailureIndicator?: ReactNode;
  children?: ReactNode;
}) {
  const enabledIntegrations = useSettings()?.enabledIntegrations;
  const updateSettings = useUpdateSettings();
  const { integrationId: unfoldedIntegrationId } = useParams();
  const navigate = useNavigate();

  if (enabledIntegrations === undefined) {
    return null;
  }
  const isEnabled = enabledIntegrations.includes(id);
  const isUnfolded = isEnabled && unfoldedIntegrationId === id;

  return (
    <Item variant="outline" role="listitem">
      <ItemMedia>
        <Icon className={cn("size-5", iconClassName)} aria-hidden />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {name}
          {isEnabled && connectionFailureIndicator}
        </ItemTitle>
      </ItemContent>
      <ItemActions>
        <Switch
          checked={isEnabled}
          onCheckedChange={(isNowEnabled) => {
            if (isNowEnabled) {
              updateSettings.mutate({ enabledIntegrations: [...enabledIntegrations, id] });
              void navigate(integrationSettingsUrl(id));
              return;
            }
            updateSettings.mutate({
              enabledIntegrations: enabledIntegrations.filter(
                (integrationId) => integrationId !== id,
              ),
            });
            if (isUnfolded) {
              void navigate(SETTINGS_INTEGRATIONS_URL);
            }
          }}
          aria-label={m.integration_enable({ name })}
        />
        {isEnabled ? (
          <Button asChild variant="ghost" size="icon-sm">
            <Link
              to={isUnfolded ? SETTINGS_INTEGRATIONS_URL : integrationSettingsUrl(id)}
              aria-expanded={isUnfolded}
              aria-label={m.integration_options({ name })}
            >
              <IconChevronDown className={cn(isUnfolded && "rotate-180")} aria-hidden />
            </Link>
          </Button>
        ) : (
          // Keeps the switch of a disabled integration aligned with the other ones.
          <span className="size-8" aria-hidden />
        )}
      </ItemActions>
      {isUnfolded && children}
    </Item>
  );
}
