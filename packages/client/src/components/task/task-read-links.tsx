import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";
import { AuthorAvatar, ChangedLines } from "@/components/task/task-github-pull-request-card";
import { AssigneeAvatar } from "@/components/task/task-jira-issue-card";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { PANEL_CARD_CLASS_NAME } from "@/components/task/task-panel-card";
import { SignalDot } from "@/components/task/task-signal-dot";
import { Skeleton } from "@/components/ui/skeleton";
import type { Signal } from "@/lib/api";
import { GITHUB_PULL_REQUEST_PART_LABELS, useGithubPullRequest } from "@/lib/github-pull-requests";
import { useJiraIssue } from "@/lib/jira-issues";
import { describeLinkStatus, isFinalLinkStatus, type LinkStatus } from "@/lib/link-statuses";
import { findGithubPullRequestPart, formatLinkAddress } from "@/lib/links";
import { describeSignal } from "@/lib/signals";

// A link is highlighted with the default color of a skeleton, which would hide it.
export const LINK_SKELETON_CLASS_NAME = "bg-muted-foreground/20";

// A label wraps under itself rather than being cut: a project of Jira names its own statuses,
// which can be longer than the card, and the name of a status is what its badge tells.
function LinkStatusBadge({ status, label }: { status: LinkStatus; label: string }) {
  const { Icon, tintClassName } = describeLinkStatus(status);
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

function ReadLinkStatus({
  status,
  signal,
}: {
  status: LinkStatus | undefined;
  signal: Extract<Signal, { kind: "status" }> | undefined;
}) {
  if (signal !== undefined) {
    return <LinkStatusBadge status={signal.value} label={describeSignal(signal).label} />;
  }
  if (status === undefined) {
    return <Skeleton className={cn("h-5 w-24 rounded-sm", LINK_SKELETON_CLASS_NAME)} />;
  }
  return <LinkStatusBadge status={status} label={describeLinkStatus(status).label} />;
}

function LinkSignalLine({ signal }: { signal: Signal }) {
  const { Icon, label, className } = describeSignal(signal);
  return (
    <span className="flex h-5 items-center gap-2">
      <Icon className={cn("size-3.5 shrink-0", className)} aria-hidden />
      {label}
    </span>
  );
}

type ReadLinkPage = { title: string; status: LinkStatus; details: ReactNode };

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
} & ComponentProps<"a">) {
  const statusSignal = signals.find((signal) => signal.kind === "status");
  const otherSignals = signals.filter((signal) => signal.kind !== "status");
  // The status the synchronization observed is the one the signals of the link come from: the one
  // read with the page only stands in for it until the link is observed.
  const status = observedStatus ?? page?.status;
  const isFinal = status !== undefined && isFinalLinkStatus(status);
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
        <span className="flex h-5 min-w-0 items-center gap-1.5 text-xs text-muted-foreground [&>svg]:size-3.5">
          <LinkServiceIcon service={service} />
          <span className="min-w-0 flex-1 truncate">{reference}</span>
          {signals.length > 0 && <SignalDot />}
        </span>
        {isPending && (
          // As tall as the line of text it stands for, so that a title on one line leaves the card
          // its height once it is read.
          <span className="flex h-5 items-center">
            <Skeleton className={cn("h-3.5 w-4/5", LINK_SKELETON_CLASS_NAME)} />
          </span>
        )}
        {isUnavailable && (
          <span className="truncate text-sm text-muted-foreground">{formatLinkAddress(url)}</span>
        )}
        {page !== null && (
          <span
            className={cn(
              "text-sm font-medium wrap-break-word",
              isFinal ? "line-clamp-1" : "line-clamp-2",
            )}
          >
            {page.title}
          </span>
        )}
        {hasStatus && (
          <span className="mt-1 flex min-w-0 items-center justify-between gap-2">
            <ReadLinkStatus status={status} signal={statusSignal} />
            {page !== null && !isFinal && (
              <span className="flex shrink-0 items-center gap-1.5 text-xs">{page.details}</span>
            )}
          </span>
        )}
      </span>
      {otherSignals.length > 0 && (
        <span className="flex min-w-0 flex-wrap gap-x-4 border-t bg-foreground/5 px-4 py-1.5 text-xs font-medium">
          {otherSignals.map((signal) => (
            <LinkSignalLine key={signal.kind} signal={signal} />
          ))}
        </span>
      )}
    </a>
  );
}

export function JiraIssueLinkCard({
  issueKey,
  ...props
}: ReadLinkProps & { issueKey: string } & ComponentProps<"a">) {
  const { data: issue, isPending } = useJiraIssue(new URL(props.url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  return (
    <ReadLinkCard
      {...props}
      service="jira"
      reference={issueKey}
      isPending={isPending}
      page={
        isAvailable
          ? {
              title: issue.summary,
              status: { service: "jira", ...issue.status },
              details: issue.assignee !== null && (
                <>
                  <AssigneeAvatar assignee={issue.assignee} />
                  <span className="sr-only">{issue.assignee.name}</span>
                </>
              ),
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
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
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
      page={
        isAvailable
          ? {
              title: pullRequest.title,
              status: { service: "github", status: pullRequest.status },
              details: (
                <>
                  <ChangedLines
                    additions={pullRequest.additions}
                    deletions={pullRequest.deletions}
                  />
                  {pullRequest.author !== null && (
                    <>
                      <AuthorAvatar author={pullRequest.author} />
                      <span className="sr-only">{pullRequest.author.login}</span>
                    </>
                  )}
                </>
              ),
            }
          : null
      }
    />
  );
}
