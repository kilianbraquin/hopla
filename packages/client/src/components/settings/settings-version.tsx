import { useQuery } from "@tanstack/react-query";
import { Item, ItemActions, ItemContent, ItemDescription, ItemTitle } from "@/components/ui/item";
import { versionQueryOptions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

export function VersionInformation() {
  const { data: version, isError } = useQuery(versionQueryOptions);

  if (version === undefined && !isError) {
    return null;
  }

  return (
    <Item variant="outline">
      <ItemContent>
        <ItemTitle>{m.settings_version()}</ItemTitle>
        <ItemDescription>{m.settings_version_description()}</ItemDescription>
      </ItemContent>
      <ItemActions>
        {version === undefined ? (
          <span className="text-destructive">{m.settings_version_load_failed()}</span>
        ) : (
          <span className="font-mono text-muted-foreground">{version}</span>
        )}
      </ItemActions>
    </Item>
  );
}
