import { cn } from "cn";
import type { ComponentType, ReactNode, SVGProps } from "react";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import { Switch } from "@/components/ui/switch";
import type { IntegrationId } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

export function IntegrationCard({
  id,
  name,
  icon: Icon,
  iconClassName,
  children,
}: {
  id: IntegrationId;
  name: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  children?: ReactNode;
}) {
  const enabledIntegrations = useSettings()?.enabledIntegrations;
  const updateSettings = useUpdateSettings();

  if (enabledIntegrations === undefined) {
    return null;
  }
  const isEnabled = enabledIntegrations.includes(id);

  return (
    <Item variant="outline" role="listitem">
      <ItemMedia>
        <Icon className={cn("size-5", iconClassName)} aria-hidden />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>{name}</ItemTitle>
      </ItemContent>
      <ItemActions>
        <Switch
          checked={isEnabled}
          onCheckedChange={(isNowEnabled) =>
            updateSettings.mutate({
              enabledIntegrations: isNowEnabled
                ? [...enabledIntegrations, id]
                : enabledIntegrations.filter((integrationId) => integrationId !== id),
            })
          }
          aria-label={m.integration_enable({ name })}
        />
      </ItemActions>
      {isEnabled && children}
    </Item>
  );
}
