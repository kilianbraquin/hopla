import { cn } from "cn";
import type { ComponentProps } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import { SignalDot } from "@/components/task/task-signal-dot";
import type { Signal } from "@/lib/api";
import type { SvgIcon } from "@/lib/link-services";
import {
  describeLinkStatus,
  type LinkStatus,
  useObservedStatusKeptUpToDate,
} from "@/lib/link-statuses";
import { describeSignal } from "@/lib/signals";
import { m } from "@/paraglide/messages.js";

// A label wraps under itself rather than being cut: a project of Jira names its own statuses,
// which can be longer than the row.
function LabelWithIcon({
  Icon,
  iconClassName,
  label,
  className,
}: {
  Icon: SvgIcon;
  iconClassName?: string;
  label: string;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 gap-1.5", className)}>
      <span className="flex h-4 shrink-0 items-center">
        <Icon className={cn("size-3.5", iconClassName)} aria-hidden />
      </span>
      <span className="min-w-0 wrap-break-word">{label}</span>
    </span>
  );
}

function LinkStatusLine({ status }: { status: LinkStatus | undefined }) {
  if (status === undefined) {
    return (
      <span className="flex h-4 items-center">
        <LinkSkeleton className="h-3 w-20" />
      </span>
    );
  }
  const { Icon, label, className } = describeLinkStatus(status);
  return <LabelWithIcon Icon={Icon} label={label} className={cn("font-medium", className)} />;
}

function SignalLine({ signal }: { signal: Signal }) {
  const { Icon, label, className } = describeSignal(signal);
  return <LabelWithIcon Icon={Icon} iconClassName={className} label={label} />;
}

type ReadLinkPage = { title: string; status: LinkStatus };

export type ReadLinkProps = {
  url: string;
  observedStatus: LinkStatus | undefined;
  signals: Signal[];
};

export function ReadLinkRow({
  url,
  service,
  reference,
  isPending,
  page,
  readAt,
  observedStatus,
  signals,
  ...anchorProps
}: ReadLinkProps & {
  service: LinkStatus["service"];
  reference: string;
  isPending: boolean;
  // Null when the page of the link cannot be read.
  page: ReadLinkPage | null;
  readAt: number;
} & ComponentProps<"a">) {
  useObservedStatusKeptUpToDate({ observedStatus, readStatus: page?.status, readAt });
  const statusSignal = signals.find((signal) => signal.kind === "status");
  const otherSignals = signals.filter((signal) => signal.kind !== "status");
  // The observed status is the one the signals of the link come from. The one read with the page,
  // which is not polled, can be older: it only stands in for it until the link is observed. The
  // dialog keeps a signal even once its status is outdated: it only tells the status of a link left
  // without an observed one, as when its task is archived in the dialog.
  const status = observedStatus ?? statusSignal?.value ?? page?.status;
  // A page that cannot be read any longer leaves its observation as it was, which would show a
  // status that no longer holds: only a signal still tells one.
  const isUnavailable = !isPending && page === null;
  const hasStatus = !isUnavailable || statusSignal !== undefined;

  return (
    <LinkRow
      {...anchorProps}
      url={url}
      icon={<LinkServiceIcon service={service} />}
      aria-busy={isPending}
    >
      <span className="flex min-w-0 gap-2">
        <span className="min-w-0 flex-1 wrap-break-word">
          {isPending && <LinkSkeleton className="mr-1.5 inline-block h-3.5 w-32 align-middle" />}
          {page !== null && <span className="mr-1.5">{page.title}</span>}
          {isUnavailable ? (
            reference
          ) : (
            // An inline block goes whole to the next line, where a text would break after a hyphen.
            <span className="inline-block max-w-full text-xs leading-4 wrap-break-word text-muted-foreground">
              {reference}
            </span>
          )}
        </span>
        {signals.length > 0 && (
          <span className="flex h-5 items-center">
            <SignalDot />
          </span>
        )}
      </span>
      <span className="flex min-w-0 flex-col gap-1 text-xs leading-4">
        {isUnavailable && (
          <span className="text-muted-foreground">{m.link_page_read_failed()}</span>
        )}
        {hasStatus && <LinkStatusLine status={status} />}
        {otherSignals.map((signal) => (
          <SignalLine key={signal.kind} signal={signal} />
        ))}
      </span>
    </LinkRow>
  );
}
