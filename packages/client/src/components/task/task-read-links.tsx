import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import { cn } from "cn";
import type { ComponentProps } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { PANEL_CARD_CLASS_NAME } from "@/components/task/task-panel-card";
import { SignalDot } from "@/components/task/task-signal-dot";
import { TaskSignals } from "@/components/task/task-signals";
import type { Signal } from "@/lib/api";
import { GITHUB_PULL_REQUEST_PART_LABELS, useGithubPullRequest } from "@/lib/github-pull-requests";
import { useJiraIssue } from "@/lib/jira-issues";
import {
  describeLinkStatus,
  type LinkStatus,
  useObservedStatusKeptUpToDate,
} from "@/lib/link-statuses";
import { findGithubPullRequestPart, formatLinkAddress } from "@/lib/links";

// A label wraps under itself rather than being cut: a project of Jira names its own statuses,
// which can be longer than the card, and the name of a status is what its badge tells.
function LinkStatusBadge({ status }: { status: LinkStatus | undefined }) {
  if (status === undefined) {
    return <LinkSkeleton className="h-5 w-24 rounded-sm" />;
  }
  const { Icon, label, tintClassName } = describeLinkStatus(status);
  return (
    <span
      className={cn(
        "flex min-w-0 gap-1.5 rounded-sm px-1.5 text-xs leading-5 font-medium",
        tintClassName,
      )}
    >
      <span className="flex h-5 shrink-0 items-center">
        <Icon className="size-3.5" aria-hidden />
      </span>
      <span className="min-w-0 wrap-break-word">{label}</span>
    </span>
  );
}

type ReadLinkPage = { title: string; status: LinkStatus };

export type ReadLinkProps = {
  url: string;
  observedStatus: LinkStatus | undefined;
  signals: Signal[];
};

function ReadLinkCard({
  url,
  service,
  reference,
  isPending,
  page,
  readAt,
  observedStatus,
  signals,
  className,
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
    <a
      {...anchorProps}
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-busy={isPending}
      className={cn(
        PANEL_CARD_CLASS_NAME,
        "flex min-w-0 flex-1 flex-col overflow-hidden outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
        className,
      )}
    >
      <span className="flex min-w-0 flex-col gap-1 px-4 pt-2 pb-2.5">
        <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs [&>svg]:size-3.5">
          <LinkServiceIcon service={service} />
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{reference}</span>
          {signals.length > 0 && <SignalDot />}
        </span>
        {isPending && (
          // As tall as the line of text it stands for, so that a title on one line leaves the card
          // its height once it is read.
          <span className="flex h-5 items-center">
            <LinkSkeleton className="h-3.5 w-4/5" />
          </span>
        )}
        {isUnavailable && (
          <span className="truncate text-sm text-muted-foreground">{formatLinkAddress(url)}</span>
        )}
        {page !== null && (
          <span className="line-clamp-2 text-sm font-medium wrap-break-word">{page.title}</span>
        )}
        {hasStatus && (
          <span className="mt-1 flex min-w-0">
            <LinkStatusBadge status={status} />
          </span>
        )}
      </span>
      {otherSignals.length > 0 && (
        <TaskSignals
          signals={otherSignals}
          className="border-t bg-foreground/5 px-4 py-1.5 font-medium"
        />
      )}
    </a>
  );
}

export function JiraIssueLinkCard({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const {
    data: issue,
    isPending,
    dataUpdatedAt,
  } = useJiraIssue(new URL(props.url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  return (
    <ReadLinkCard
      {...props}
      service="jira"
      reference={issueKey}
      isPending={isPending}
      readAt={dataUpdatedAt}
      page={
        isAvailable
          ? {
              title: issue.summary,
              status: { service: "jira", ...issue.status },
            }
          : null
      }
    />
  );
}

export function GithubPullRequestLinkCard({
  reference,
  ...props
}: ReadLinkProps & { reference: GithubPullRequestReference } & ComponentProps<"a">) {
  const { data: pullRequest, isPending, dataUpdatedAt } = useGithubPullRequest(reference);
  const repositoryAndNumber = `${reference.repository}#${reference.number}`;
  const part = findGithubPullRequestPart(props.url);
  const repositoryNumberAndPart =
    part === null
      ? repositoryAndNumber
      : `${repositoryAndNumber} · ${GITHUB_PULL_REQUEST_PART_LABELS[part]}`;
  const isAvailable = pullRequest !== undefined && pullRequest !== null;
  return (
    <ReadLinkCard
      {...props}
      service="github"
      reference={repositoryNumberAndPart}
      isPending={isPending}
      readAt={dataUpdatedAt}
      page={
        isAvailable
          ? {
              title: pullRequest.title,
              status: { service: "github", status: pullRequest.status },
            }
          : null
      }
    />
  );
}
