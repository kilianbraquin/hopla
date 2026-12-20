import { IconArrowRight } from "@tabler/icons-react";
import type { ReactNode } from "react";
import {
  LinkCardProperties,
  LinkCardProperty,
  LinkCardSkeleton,
  LinkCardStatus,
  LinkHoverCard,
  UnavailableLinkCard,
} from "@/components/task/task-link-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import GithubIcon from "@/icons/brands/github.svg?react";
import type { GithubPullRequest } from "@/lib/api";
import { formatElapsedTime } from "@/lib/format";
import {
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  useGithubPullRequest,
} from "@/lib/github-pull-requests";
import type { GithubPullRequestReference } from "@hopla/backend/link-addresses";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

const STATUS_CLASS_NAMES: Record<GithubPullRequest["status"], string> = {
  draft: "bg-foreground/10 text-foreground",
  reviewNeeded: "bg-status-in-progress/15 text-status-in-progress",
  changesRequested: "bg-destructive/15 text-destructive",
  approved: "bg-status-done/15 text-status-done",
  merged: "bg-github-merged/15 text-github-merged",
  closed: "bg-destructive/15 text-destructive",
};

const lineCountFormat = new Intl.NumberFormat(getLocale());

function Author({ author }: { author: NonNullable<GithubPullRequest["author"]> }) {
  return (
    <>
      <Avatar className="size-5">
        <AvatarImage src={author.avatarUrl} alt="" />
        <AvatarFallback className="text-[10px]">
          {author.login.slice(0, 2).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <span className="truncate">{author.login}</span>
    </>
  );
}

function Branches({ headBranch, baseBranch }: { headBranch: string; baseBranch: string }) {
  return (
    <>
      <span className="truncate" title={headBranch}>
        {headBranch}
      </span>
      <IconArrowRight className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="max-w-1/2 shrink-0 truncate" title={baseBranch}>
        {baseBranch}
      </span>
    </>
  );
}

export function ChangedLines({ additions, deletions }: { additions: number; deletions: number }) {
  return (
    <>
      <span className="text-status-done">+{lineCountFormat.format(additions)}</span>
      <span className="text-destructive">−{lineCountFormat.format(deletions)}</span>
    </>
  );
}

function PullRequestDetails({
  reference,
  pullRequest,
  status,
}: {
  reference: GithubPullRequestReference;
  pullRequest: GithubPullRequest;
  status: GithubPullRequest["status"];
}) {
  return (
    <>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <GithubIcon className="size-3.5 shrink-0 text-foreground" aria-hidden />
        <span className="shrink-0 text-foreground">
          {reference.repository}#{reference.number}
        </span>
        <span className="truncate">· {reference.owner}</span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm font-medium">{pullRequest.title}</p>
      <LinkCardProperties>
        <LinkCardProperty label={m.label_status()}>
          <LinkCardStatus className={STATUS_CLASS_NAMES[status]}>
            {GITHUB_PULL_REQUEST_STATUS_LABELS[status]}
          </LinkCardStatus>
        </LinkCardProperty>
        {pullRequest.author !== null && (
          <LinkCardProperty label={m.github_pull_request_author()}>
            <Author author={pullRequest.author} />
          </LinkCardProperty>
        )}
        <LinkCardProperty label={m.github_pull_request_branch()}>
          <Branches headBranch={pullRequest.headBranch} baseBranch={pullRequest.baseBranch} />
        </LinkCardProperty>
        <LinkCardProperty label={m.github_pull_request_lines()}>
          <ChangedLines additions={pullRequest.additions} deletions={pullRequest.deletions} />
        </LinkCardProperty>
        <LinkCardProperty label={m.label_updated()}>
          {m.elapsed_ago({ elapsed: formatElapsedTime(pullRequest.updatedAt) })}
        </LinkCardProperty>
      </LinkCardProperties>
    </>
  );
}

function GithubPullRequestCard({
  url,
  reference,
  observedStatus,
}: {
  url: string;
  reference: GithubPullRequestReference;
  observedStatus: GithubPullRequest["status"] | undefined;
}) {
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
  if (isPending) {
    return <LinkCardSkeleton />;
  }
  if (pullRequest === undefined || pullRequest === null) {
    return <UnavailableLinkCard message={m.github_pull_request_unavailable()} url={url} />;
  }
  return (
    <PullRequestDetails
      reference={reference}
      pullRequest={pullRequest}
      status={observedStatus ?? pullRequest.status}
    />
  );
}

export function GithubPullRequestHoverCard({
  url,
  reference,
  observedStatus,
  children,
}: {
  url: string;
  reference: GithubPullRequestReference;
  observedStatus: GithubPullRequest["status"] | undefined;
  children: ReactNode;
}) {
  return (
    <LinkHoverCard
      card={
        <GithubPullRequestCard url={url} reference={reference} observedStatus={observedStatus} />
      }
    >
      {children}
    </LinkHoverCard>
  );
}
