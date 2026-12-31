import type { ReactNode } from "react";
import { TerminalCommand } from "@/components/copyable-code";
import { ChangelogDialog } from "@/components/settings/settings-changelog-dialog";
import { SettingsSurface } from "@/components/settings/settings-surface";
import { Button } from "@/components/ui/button";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import type { useVersions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

// `brew upgrade` reads the tap again once a day at most, and finds no release published since
// without `brew update`. Homebrew removes the files of the previous release, which the running
// service still serves the client from until it restarts.
const HOMEBREW_UPDATE_COMMAND = "brew update && brew upgrade hopla && brew services restart hopla";

function ChangelogButton() {
  const changelogDialog = useForegroundDialog();
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => changelogDialog.setIsOpen(true)}>
        {m.settings_changelog_open()}
      </Button>
      <ChangelogDialog open={changelogDialog.isOpen} onOpenChange={changelogDialog.setIsOpen} />
    </>
  );
}

function VersionCard({
  title = "Hopla",
  detail,
  action = <ChangelogButton />,
  children,
}: {
  title?: string;
  detail: ReactNode;
  action?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <section aria-label={m.settings_version()}>
      <SettingsSurface>
        <div className="px-4 py-3.5">
          <div className="flex items-start gap-3.5">
            <img src="/favicon.svg" alt="" className="size-11 shrink-0" />
            <div className="flex min-h-11 min-w-0 flex-1 flex-wrap items-center gap-x-3.5 gap-y-3">
              <div className="flex-1">
                {/* A title too long to stand beside the button sends it to the next line instead of wrapping. */}
                <p className="text-base leading-snug font-semibold whitespace-nowrap">{title}</p>
                <p className="text-muted-foreground">{detail}</p>
              </div>
              {action}
            </div>
          </div>
          {children}
        </div>
      </SettingsSurface>
    </section>
  );
}

export function VersionInformation({ versions }: { versions: ReturnType<typeof useVersions> }) {
  const { version, latestVersion, hasVersionLoadFailed, hasLatestVersionLoadFailed } = versions;

  if (hasVersionLoadFailed) {
    return (
      <VersionCard
        detail={<span className="text-destructive">{m.settings_version_load_failed()}</span>}
        action={null}
      />
    );
  }
  if (version === undefined) {
    return null;
  }
  if (latestVersion?.isNewer === true) {
    return (
      <VersionCard
        title={m.settings_version_available({ version: latestVersion.version })}
        detail={m.settings_version_installed({ version })}
      >
        <p className="mt-4 text-muted-foreground">{m.settings_version_update()}</p>
        <TerminalCommand command={HOMEBREW_UPDATE_COMMAND} className="mt-2 mb-0.5" />
      </VersionCard>
    );
  }
  if (latestVersion !== undefined) {
    return <VersionCard detail={m.settings_version_up_to_date({ version })} />;
  }
  return (
    <VersionCard detail={m.settings_version_number({ version })}>
      {hasLatestVersionLoadFailed && (
        <p className="mt-2 text-muted-foreground @md/page-column:ml-14.5">
          {m.settings_latest_version_load_failed()}
        </p>
      )}
    </VersionCard>
  );
}
