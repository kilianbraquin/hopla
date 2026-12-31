import { useQuery } from "@tanstack/react-query";
import { Markdown } from "@/components/markdown";
import { ScrollableDialog } from "@/components/scrollable-dialog";
import { releasesQueryOptions } from "@/lib/version";
import { m } from "@/paraglide/messages.js";

function Changelog() {
  // `isError` turns false while a failed read is made again: the message would come and go.
  const { data: releases, isFetched } = useQuery(releasesQueryOptions);

  if (releases === undefined) {
    return isFetched ? (
      <p className="text-sm text-destructive">{m.settings_changelog_load_failed()}</p>
    ) : null;
  }
  return (
    <div className="flex flex-col gap-8">
      {releases.map(({ version, description }) => (
        <Markdown key={version}>{description}</Markdown>
      ))}
    </div>
  );
}

export function ChangelogDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ScrollableDialog title={m.settings_changelog()} open={open} onOpenChange={onOpenChange}>
      <Changelog />
    </ScrollableDialog>
  );
}
