import { LinkBadge, LinkBadgeLabel } from "@/components/task/task-link-badge";
import { LinkPreview } from "@/components/task/task-link-preview";
import type { Signal } from "@/lib/api";
import { LINK_SERVICES } from "@/lib/link-services";
import { describeGithubChecks } from "@/lib/github-pull-requests";
import { describeLinkStatus } from "@/lib/link-statuses";
import { m } from "@/paraglide/messages.js";

function labelSignal(signal: Signal): string {
  switch (signal.kind) {
    case "status":
      return describeLinkStatus(signal.value).label;
    case "comments":
      return m.label_new_comment();
    case "checks":
      return describeGithubChecks(signal.value.state).label;
  }
}

export function InboxSignalBadge({ signal }: { signal: Signal }) {
  const { Icon, iconClassName } = LINK_SERVICES[signal.value.service];
  return (
    <LinkPreview url={signal.url}>
      <LinkBadge className="mr-1 align-[-1px]">
        <Icon className={iconClassName} aria-hidden />
        <LinkBadgeLabel>{labelSignal(signal)}</LinkBadgeLabel>
      </LinkBadge>
    </LinkPreview>
  );
}
