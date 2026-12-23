import { IconMessageCircle } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";
import { LabelWithIcon } from "@/components/task/task-label-with-icon";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import { SignalDot } from "@/components/task/task-signal-dot";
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

function CapitalizedLine({
  labelInSentence,
  ...iconProps
}: {
  labelInSentence: string;
  Icon: SvgIcon;
  iconClassName: string;
}) {
  return (
    <LabelWithIcon
      {...iconProps}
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
    <CapitalizedLine
      Icon={IconMessageCircle}
      iconClassName="text-muted-foreground"
      labelInSentence={labelSignalInSentence(signal)}
    />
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
  isUnreachable,
  page,
  readAt,
  observedStatus,
  observedChecks,
  signals,
  ...rowProps
}: ReadLinkProps & {
  service: LinkStatus["service"];
  reference: string;
  isPending: boolean;
  isUnreachable: boolean;
  // Null when the page of the link cannot be read.
  page: ReadLinkPage | null;
  readAt: number;
} & ComponentProps<"a">) {
  useObservationsKeptUpToDate({ observedStatus, observedChecks, page, readAt });
  const statusSignal = signals.find((signal) => signal.kind === "status");
  const checksSignal = signals.find((signal) => signal.kind === "checks");
  const commentsSignal = signals.find((signal) => signal.kind === "comments");
  // The signals of the link come from its observations. The page, which is not polled, can be older:
  // it only stands in for them until the link is observed.
  const status = observedStatus ?? page?.status;
  const checks = observedChecks ?? page?.checks;
  const isUnavailable = !isPending && page === null;
  // A page that is gone or refused leaves its observations as they were, which would show a status
  // and checks that no longer hold: only the ones with a signal are still shown. A service out of
  // reach tells nothing against them.
  const mayObservationsHold = !isUnavailable || isUnreachable;
  const hasStatus = mayObservationsHold
    ? isPending || status !== undefined
    : statusSignal !== undefined;
  const hasChecks = mayObservationsHold || checksSignal !== undefined;

  return (
    <LinkRow {...rowProps} icon={<LinkServiceIcon service={service} />} aria-busy={isPending}>
      <span className="flex gap-2">
        <span className="min-w-0 flex-1 wrap-break-word">
          {isPending && <LinkSkeleton className="mr-0.5 inline-block h-3.5 w-32 align-middle" />}
          {page !== null && <span className="mr-0.5">{page.title}</span>}{" "}
          {isUnavailable ? (
            reference
          ) : (
            // An inline block goes whole to the next line, where a text would break after a hyphen.
            <span className="inline-block max-w-full text-xs text-muted-foreground">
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
      {isUnavailable && (
        <span className="text-xs text-muted-foreground">{m.link_page_read_failed()}</span>
      )}
      {hasStatus && <LinkStatusLine status={status} />}
      {hasChecks && checks !== undefined && checks.state !== "none" && (
        <ChecksLine state={checks.state} />
      )}
      {commentsSignal !== undefined && <CommentsSignalLine signal={commentsSignal} />}
    </LinkRow>
  );
}
