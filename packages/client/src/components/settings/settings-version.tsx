import { useQuery } from "@tanstack/react-query";
import { TerminalCommand } from "@/components/copyable-code";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemFooter,
  ItemTitle,
} from "@/components/ui/item";
import { latestVersionQueryOptions, versionQueryOptions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

// `brew upgrade` reads the tap again once a day at most, and finds no release published since
// without `brew update`. Homebrew removes the files of the previous release, which the running
// service still serves the client from until it restarts.
const HOMEBREW_UPDATE_COMMAND = "brew update && brew upgrade hopla && brew services restart hopla";

function HomebrewUpdate() {
  const { data: latestVersion } = useQuery(latestVersionQueryOptions);

  if (latestVersion?.isNewer !== true) {
    return null;
  }

  return (
    <ItemFooter className="flex-col items-stretch gap-2 border-t pt-3.5">
      <p>{m.settings_version_available({ version: latestVersion.version })}</p>
      <TerminalCommand command={HOMEBREW_UPDATE_COMMAND} />
    </ItemFooter>
  );
}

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
          <span className="font-mono text-muted-foreground">{version.version}</span>
        )}
      </ItemActions>
      {version?.isInstalledWithHomebrew === true && <HomebrewUpdate />}
    </Item>
  );
}
