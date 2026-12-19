import { LinkBadge } from "@/components/task/task-link-badge";
import { LinkPreview } from "@/components/task/task-link-preview";
import type { Signal } from "@/lib/api";
import { LINK_SERVICES } from "@/lib/link-services";
import { describeLinkStatus } from "@/lib/link-statuses";
import { m } from "@/paraglide/messages.js";

function labelSignal(signal: Signal): string {
  switch (signal.kind) {
    case "status":
      return describeLinkStatus(signal.value).label;
    case "comments":
      return m.label_new_comment();
  }
}

export function InboxSignalBadge({ signal }: { signal: Signal }) {
  const { Icon, iconClassName } = LINK_SERVICES[signal.value.service];
  return (
    <LinkPreview url={signal.url}>
      <LinkBadge className="mr-1 align-[-1px]">
        <Icon className={iconClassName} aria-hidden />
        {/* A project of Jira names its own statuses, which can be longer than the row. */}
        <span className="min-w-0 truncate">{labelSignal(signal)}</span>
      </LinkBadge>
    </LinkPreview>
  );
}
