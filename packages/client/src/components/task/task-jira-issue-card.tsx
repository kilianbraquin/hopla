import {
  IconChevronDown,
  IconChevronsDown,
  IconChevronsUp,
  IconChevronUp,
  IconEqual,
  IconUserCircle,
} from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentType, ReactNode, SVGProps } from "react";
import {
  LinkCardProperties,
  LinkCardProperty,
  LinkCardSkeleton,
  LinkCardStatus,
  LinkHoverCard,
  UnavailableLinkCard,
} from "@/components/task/task-link-card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import JiraIcon from "@/icons/brands/jira.svg?react";
import type { JiraIssue } from "@/lib/api";
import { ATLASSIAN_BLUE } from "@/lib/brand-colors";
import { formatElapsedTime } from "@/lib/format";
import { useJiraIssue } from "@/lib/jira-issues";
import { m } from "@/paraglide/messages.js";

const STATUS_CATEGORY_CLASS_NAMES: Record<JiraIssue["status"]["category"], string> = {
  new: "bg-foreground/10 text-foreground",
  undefined: "bg-foreground/10 text-foreground",
  indeterminate: "bg-jira-in-progress/15 text-jira-in-progress",
  done: "bg-status-done/15 text-status-done",
};

// The default priorities of Jira: a site can rename them or add others, which show without
// an icon.
const PRIORITY_ICONS: Partial<Record<string, ComponentType<SVGProps<SVGSVGElement>>>> = {
  Highest: IconChevronsUp,
  High: IconChevronUp,
  Medium: IconEqual,
  Low: IconChevronDown,
  Lowest: IconChevronsDown,
};

function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .map((word) => word.charAt(0))
    .join("")
    .slice(0, 2);
}

function Assignee({ assignee }: { assignee: JiraIssue["assignee"] }) {
  if (assignee === null) {
    return (
      <>
        <IconUserCircle className="size-5 shrink-0 text-muted-foreground" aria-hidden />
        <span className="truncate text-muted-foreground">{m.jira_issue_unassigned()}</span>
      </>
    );
  }
  return (
    <>
      <Avatar className="size-5">
        <AvatarImage src={assignee.avatarUrl} alt="" />
        <AvatarFallback className="text-[10px]">{initialsOf(assignee.name)}</AvatarFallback>
      </Avatar>
      <span className="truncate">{assignee.name}</span>
    </>
  );
}

function Priority({ priority }: { priority: string }) {
  const PriorityIcon = PRIORITY_ICONS[priority];
  return (
    <>
      {PriorityIcon !== undefined && (
        <PriorityIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden />
      )}
      <span className="truncate">{priority}</span>
    </>
  );
}

function IssueDetails({ issue, status }: { issue: JiraIssue; status: JiraIssue["status"] }) {
  return (
    <>
      <div className="flex items-center gap-1.5 text-muted-foreground">
        <JiraIcon className={cn("size-3.5 shrink-0", ATLASSIAN_BLUE)} aria-hidden />
        <span className="text-foreground">{issue.key}</span>
        <span className="truncate">· {issue.type}</span>
      </div>
      <p className="mt-1.5 line-clamp-2 text-sm font-medium">{issue.summary}</p>
      <LinkCardProperties>
        <LinkCardProperty label={m.label_status()}>
          <LinkCardStatus className={STATUS_CATEGORY_CLASS_NAMES[status.category]}>
            {status.name}
          </LinkCardStatus>
        </LinkCardProperty>
        <LinkCardProperty label={m.jira_issue_assignee()}>
          <Assignee assignee={issue.assignee} />
        </LinkCardProperty>
        {issue.priority !== null && (
          <LinkCardProperty label={m.jira_issue_priority()}>
            <Priority priority={issue.priority} />
          </LinkCardProperty>
        )}
        {issue.parent !== null && (
          <LinkCardProperty label={m.jira_issue_parent()}>
            <span className="truncate" title={issue.parent.key}>
              {issue.parent.summary}
            </span>
          </LinkCardProperty>
        )}
        <LinkCardProperty label={m.label_updated()}>
          {m.elapsed_ago({ elapsed: formatElapsedTime(issue.updatedAt) })}
        </LinkCardProperty>
      </LinkCardProperties>
    </>
  );
}

function JiraIssueCard({
  url,
  issueKey,
  observedStatus,
}: {
  url: string;
  issueKey: string;
  observedStatus: JiraIssue["status"] | undefined;
}) {
  const { data: issue, isPending } = useJiraIssue(new URL(url).hostname, issueKey);
  if (isPending) {
    return <LinkCardSkeleton />;
  }
  if (issue === undefined || issue === null) {
    return <UnavailableLinkCard message={m.jira_issue_unavailable()} url={url} />;
  }
  return <IssueDetails issue={issue} status={observedStatus ?? issue.status} />;
}

export function JiraIssueHoverCard({
  url,
  issueKey,
  observedStatus,
  children,
}: {
  url: string;
  issueKey: string;
  observedStatus: JiraIssue["status"] | undefined;
  children: ReactNode;
}) {
  return (
    <LinkHoverCard
      card={<JiraIssueCard url={url} issueKey={issueKey} observedStatus={observedStatus} />}
    >
      {children}
    </LinkHoverCard>
  );
}
