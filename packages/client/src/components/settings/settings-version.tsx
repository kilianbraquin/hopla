import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { useVersion } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

export function VersionSetting() {
  const version = useVersion();

  if (version === undefined) {
    return null;
  }

  return (
    <Item variant="outline">
      <ItemContent>
        <ItemTitle>{m.settings_version()}</ItemTitle>
        <ItemDescription>{m.settings_version_description()}</ItemDescription>
      </ItemContent>
      <ItemActions>
        <span className="font-mono text-muted-foreground">{version}</span>
      </ItemActions>
    </Item>
  );
}
