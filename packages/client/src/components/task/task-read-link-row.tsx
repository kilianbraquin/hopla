import { IconMessageCircle } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";
import { LabelWithIcon } from "@/components/task/task-label-with-icon";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import type { Signal } from "@/lib/api";
import {
  type ExistingChecksState,
  GITHUB_CHECKS_CLASS_NAMES,
  GITHUB_CHECKS_ICONS,
  GITHUB_CHECKS_LABELS_IN_SENTENCE,
  type LinkChecks,
} from "@/lib/github-pull-requests";
import type { SvgIcon } from "@/lib/link-services";
import {
  describeLinkStatus,
  type LinkStatus,
  useObservationsKeptUpToDate,
} from "@/lib/link-statuses";
import { labelSignalInSentence } from "@/lib/signals";
import { m } from "@/paraglide/messages.js";

const SIGNALED_LINK_CLASS_NAME = "bg-foreground/7 hover:bg-foreground/11";

function ReadLinkIcon({
  service,
  status,
}: {
  service: LinkStatus["service"];
  status: LinkStatus | undefined;
}) {
  const description = status === undefined ? undefined : describeLinkStatus(status);
  if (description?.IconReplacingLogo === undefined) {
    return <LinkServiceIcon service={service} />;
  }
  const { IconReplacingLogo, className } = description;
  return <IconReplacingLogo className={cn("shrink-0", className)} aria-hidden />;
}

function LinkStatusLabel({ status }: { status: LinkStatus }) {
  const { label, className } = describeLinkStatus(status);
  return (
    <span className={cn("max-w-1/2 shrink-0 text-right wrap-break-word", className)}>{label}</span>
  );
}

function CapitalizedLine({
  labelInSentence,
  ...iconProps
}: {
  labelInSentence: string;
  Icon: SvgIcon;
  iconClassName?: string;
}) {
  return (
    <LabelWithIcon
      {...iconProps}
      className="text-muted-foreground"
      label={<span className="block first-letter:uppercase">{labelInSentence}</span>}
    />
  );
}

function ChecksLine({ state }: { state: ExistingChecksState }) {
  return (
    <CapitalizedLine
      Icon={GITHUB_CHECKS_ICONS[state]}
      iconClassName={GITHUB_CHECKS_CLASS_NAMES[state]}
      labelInSentence={GITHUB_CHECKS_LABELS_IN_SENTENCE[state]}
    />
  );
}

function CommentsSignalLine({ signal }: { signal: Signal }) {
  return (
    <CapitalizedLine Icon={IconMessageCircle} labelInSentence={labelSignalInSentence(signal)} />
  );
}

type ReadLinkPage = { title: string; status: LinkStatus; checks?: LinkChecks };

export type ReadLinkProps = {
  url: string;
  observedStatus: LinkStatus | undefined;
  observedChecks: LinkChecks | undefined;
  signals: Signal[];
};

export function ReadLinkRow({
  service,
  reference,
  isPending,
  page,
  readAt,
  observedStatus,
  observedChecks,
  signals,
  className,
  ...rowProps
}: ReadLinkProps & {
  service: LinkStatus["service"];
  reference: string;
  // Until a first read answers or fails. The isPending of a query is true again at each read that
  // follows a failed one, and the skeleton would take the place of the failure.
  isPending: boolean;
  // Null when the page of the link is gone or refused, undefined until it is read.
  page: ReadLinkPage | null | undefined;
  readAt: number;
} & ComponentProps<"a">) {
  useObservationsKeptUpToDate({ observedStatus, observedChecks, page, readAt });
  const statusSignal = signals.find((signal) => signal.kind === "status");
  const checksSignal = signals.find((signal) => signal.kind === "checks");
  const commentsSignal = signals.find((signal) => signal.kind === "comments");
  // The signals of the link come from its observations. The page, which is not polled, can be older:
  // it only stands in for them until the link is observed.
  // A page that is gone or refused leaves its observations as they were, which would show a status
  // and checks that no longer hold: only the ones with a signal are still shown. A page that was
  // not read tells nothing against them.
  const isGoneOrRefused = page === null;
  const status =
    isGoneOrRefused && statusSignal === undefined ? undefined : (observedStatus ?? page?.status);
  const checks =
    isGoneOrRefused && checksSignal === undefined ? undefined : (observedChecks ?? page?.checks);
  const isSignaled = signals.length > 0;
  const isUnavailable = !isPending && (page === null || page === undefined);

  return (
    <LinkRow
      {...rowProps}
      icon={<ReadLinkIcon service={service} status={status} />}
      className={cn(isSignaled && SIGNALED_LINK_CLASS_NAME, className)}
      aria-busy={isPending}
    >
      <span className="wrap-break-word">
        {isPending ? (
          <LinkSkeleton className="inline-block h-3.5 w-32 align-middle" />
        ) : (
          (page?.title ?? reference)
        )}
        {isSignaled && <span className="sr-only"> {m.label_unread()}</span>}
      </span>
      <span className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 wrap-break-word">
          {isUnavailable ? m.link_page_read_failed() : reference}
        </span>
        {status !== undefined && <LinkStatusLabel status={status} />}
        {status === undefined && isPending && (
          <span className="flex h-4 shrink-0 items-center">
            <LinkSkeleton className="h-3 w-16" />
          </span>
        )}
      </span>
      {checks !== undefined && checks.state !== "none" && <ChecksLine state={checks.state} />}
      {commentsSignal !== undefined && <CommentsSignalLine signal={commentsSignal} />}
    </LinkRow>
  );
}
