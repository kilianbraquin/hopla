import { cn } from "cn";
import { LinkPreview } from "@/components/task/task-link-preview";
import type { Signal } from "@/lib/api";
import { LINK_SERVICES } from "@/lib/link-services";
import { describeLinkStatus } from "@/lib/link-statuses";
import { m } from "@/paraglide/messages.js";

function describeSignal(signal: Signal): { label: string; className: string } {
  switch (signal.kind) {
    case "status":
      return describeLinkStatus(signal.value);
    case "comments":
      return { label: m.label_new_comment(), className: "text-foreground" };
  }
}

export function InboxSignalBadge({ signal }: { signal: Signal }) {
  const { Icon } = LINK_SERVICES[signal.value.service];
  const { label, className } = describeSignal(signal);

  return (
    <LinkPreview url={signal.url}>
      <span
        className={cn(
          // The background is the color of the text, so that a badge keeps one color.
          "mr-1 inline-flex items-center gap-1 rounded-full bg-current/15 px-1.5 align-[-1px] text-[11px] leading-4 font-medium",
          className,
        )}
      >
        <Icon className="size-3 shrink-0" aria-hidden />
        {label}
      </span>
    </LinkPreview>
  );
}
