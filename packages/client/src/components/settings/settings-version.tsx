import { IconInfoCircle } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { TerminalCommand } from "@/components/copyable-code";
import { SettingsRow } from "@/components/settings/settings-surface";
import { useLatestVersion, versionQueryOptions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

// `brew upgrade` reads the tap again once a day at most, and finds no release published since
// without `brew update`. Homebrew removes the files of the previous release, which the running
// service still serves the client from until it restarts.
const HOMEBREW_UPDATE_COMMAND = "brew update && brew upgrade hopla && brew services restart hopla";

function VersionRow({ children }: { children: ReactNode }) {
  return (
    <SettingsRow icon={<IconInfoCircle aria-hidden />} label={m.settings_version()}>
      {children}
    </SettingsRow>
  );
}

function VersionNumber({ version }: { version: string }) {
  return <span className="font-mono text-muted-foreground">{version}</span>;
}

function HomebrewVersion({ version }: { version: string }) {
  const latestVersion = useLatestVersion();

  if (latestVersion?.isNewer !== true) {
    return (
      <VersionRow>
        <VersionNumber version={version} />
      </VersionRow>
    );
  }
  return (
    <div>
      <VersionRow>
        <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground">
          {m.settings_version_available({ version: latestVersion.version })}
        </span>
        <VersionNumber version={version} />
      </VersionRow>
      <TerminalCommand command={HOMEBREW_UPDATE_COMMAND} className="mx-4 mb-4" />
    </div>
  );
}

export function VersionInformation() {
  const { data: version, isError } = useQuery(versionQueryOptions);

  if (version === undefined) {
    return isError ? (
      <VersionRow>
        <span className="text-destructive">{m.settings_version_load_failed()}</span>
      </VersionRow>
    ) : null;
  }
  if (version.isInstalledWithHomebrew) {
    return <HomebrewVersion version={version.version} />;
  }
  return (
    <VersionRow>
      <VersionNumber version={version.version} />
    </VersionRow>
  );
}
