import {
  findGithubPullRequest,
  findJiraIssueKey,
  type GithubPullRequestReference,
} from "@hopla/backend/link-addresses";
import {
  IconCheck,
  IconCopy,
  IconMessageCircle,
  IconPencil,
  IconPlus,
  IconTrash,
} from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useRef, useState, type ComponentProps, type ReactNode } from "react";
import { toast } from "sonner";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { LinkPreview } from "@/components/task/task-link-preview";
import { LinkUrlField } from "@/components/task/task-link-url-field";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addLink,
  DuplicateLinkError,
  removeLink,
  type Signal,
  type SignaledTask,
  updateLink,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import {
  GITHUB_PULL_REQUEST_PART_LABELS,
  GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES,
  GITHUB_PULL_REQUEST_STATUS_LABELS,
  useGithubPullRequest,
} from "@/lib/github-pull-requests";
import { useMarkTasksSeen } from "@/lib/inbox";
import { JIRA_STATUS_CATEGORY_CLASS_NAMES, useJiraIssue } from "@/lib/jira-issues";
import { useLinkPage } from "@/lib/link-pages";
import { describeLinkStatus } from "@/lib/link-statuses";
import {
  findGithubPullRequestPart,
  recognizeLink,
  sortLinks,
  splitLinkAddress,
  type RecognizedLink,
} from "@/lib/links";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

function copyLink(url: string): void {
  navigator.clipboard.writeText(url).then(
    () => toast.success(m.link_copied()),
    () => toast.error(m.link_copy_failed()),
  );
}

// The favicon takes the place of the web icon once it is loaded: a site may have none at the
// address its page gives.
function LinkFavicon({ url }: { url: string }) {
  const [isLoaded, setIsLoaded] = useState(false);
  return (
    <>
      {!isLoaded && <WebIcon />}
      <img
        src={url}
        alt=""
        referrerPolicy="no-referrer"
        className={cn("size-4 shrink-0", !isLoaded && "hidden")}
        onLoad={() => setIsLoaded(true)}
      />
    </>
  );
}

function LinkLabel({ children }: { children: string }) {
  return <span className="min-w-0 flex-1 truncate">{children}</span>;
}

function RecognizedLinkIconAndLabel({ link }: { link: RecognizedLink }) {
  return (
    <>
      <LinkServiceIcon service={link.service} />
      <LinkLabel>{link.label}</LinkLabel>
    </>
  );
}

function UnrecognizedLinkIconAndLabel({ url }: { url: string }) {
  const { data: page } = useLinkPage(url);
  const faviconUrl = page?.faviconUrl;
  const title = page?.title ?? null;
  const { host, path } = splitLinkAddress(url);
  return (
    <>
      {faviconUrl === undefined ? <WebIcon /> : <LinkFavicon key={faviconUrl} url={faviconUrl} />}
      {title === null ? (
        <span className="min-w-0 flex-1 truncate text-muted-foreground">
          <span className="text-foreground">{host}</span>
          {path}
        </span>
      ) : (
        <LinkLabel>{title}</LinkLabel>
      )}
    </>
  );
}

function LinkIconAndLabel({ url }: { url: string }) {
  const recognizedLink = recognizeLink(url);
  return recognizedLink === null ? (
    <UnrecognizedLinkIconAndLabel url={url} />
  ) : (
    <RecognizedLinkIconAndLabel link={recognizedLink} />
  );
}

function formatLinkAddress(url: string): string {
  const { host, path } = splitLinkAddress(url);
  return `${host}${path}`;
}

// The second line of a row starts under its label, after the width of the icon and of its gap.
const LINK_SECOND_LINE_CLASS_NAME = "ml-6 min-w-0 basis-full";

function LinkSecondaryText({ children }: { children: string }) {
  return (
    <span
      className={cn(
        LINK_SECOND_LINE_CLASS_NAME,
        "truncate text-xs font-normal text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

function LinkStatus({ className, children }: { className: string; children: ReactNode }) {
  return <span className={cn("ml-auto shrink-0 text-xs", className)}>{children}</span>;
}

function UnavailableLinkStatus() {
  return <LinkStatus className="text-muted-foreground">{m.link_unavailable()}</LinkStatus>;
}

const SIGNAL_KIND_ORDER: Signal["kind"][] = ["status", "comments"];

// As wide as the icon of its link, which it stands under, so that the text of a signal starts
// where the label does.
const SIGNAL_ICON_CLASS_NAME = "m-px size-3.5 shrink-0";

function LinkSignalLine({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <span className="flex items-start gap-2">
      {icon}
      <span className="min-w-0 flex-1 wrap-break-word">{children}</span>
    </span>
  );
}

// The arrow stays with the status it leads to when the line wraps.
function LinkStatusChange({ signal }: { signal: Extract<Signal, { kind: "status" }> }) {
  const seenStatus = describeLinkStatus(signal.seenValue);
  const status = describeLinkStatus(signal.value);
  return (
    <>
      <span className="text-muted-foreground">{seenStatus.label} →</span>
      {"\u00a0"}
      <span className={status.className}>{status.label}</span>
    </>
  );
}

function LinkSignal({ signal }: { signal: Signal }) {
  switch (signal.kind) {
    case "status": {
      const { Icon, className } = describeLinkStatus(signal.value);
      return (
        <LinkSignalLine
          icon={<Icon className={cn(SIGNAL_ICON_CLASS_NAME, className)} aria-hidden />}
        >
          <LinkStatusChange signal={signal} />
        </LinkSignalLine>
      );
    }
    case "comments":
      return (
        <LinkSignalLine icon={<IconMessageCircle className={SIGNAL_ICON_CLASS_NAME} aria-hidden />}>
          {m.label_new_comment()}
        </LinkSignalLine>
      );
  }
}

function LinkSignals({ signals }: { signals: Signal[] }) {
  const sortedSignals = signals.toSorted(
    (signal, otherSignal) =>
      SIGNAL_KIND_ORDER.indexOf(signal.kind) - SIGNAL_KIND_ORDER.indexOf(otherSignal.kind),
  );
  return (
    <span className="mt-1 flex min-w-0 basis-full flex-col gap-0.5 text-xs leading-4 font-normal">
      {sortedSignals.map((signal) => (
        <LinkSignal key={signal.kind} signal={signal} />
      ))}
    </span>
  );
}

export function MarkTaskSeenButton({ signaledTask }: { signaledTask: SignaledTask }) {
  const markSeen = useMarkTasksSeen();
  return (
    // The text of the button ends where the statuses of the links end.
    <Button
      variant="ghost"
      size="xs"
      className="-mr-2 text-muted-foreground hover:text-foreground"
      disabled={markSeen.isPending}
      onClick={() => markSeen.mutate([signaledTask])}
    >
      <IconCheck aria-hidden />
      {m.action_mark_seen()}
    </Button>
  );
}

// A row is highlighted with the default color of a skeleton, which would hide it.
const LINK_SKELETON_CLASS_NAME = "h-3 bg-muted-foreground/20";

function LinkSecondaryTextSkeleton({ className }: { className: string }) {
  return (
    // As tall as the line of text it stands for, so that the row keeps its height once it is read.
    <Skeleton
      className={cn(LINK_SECOND_LINE_CLASS_NAME, "my-0.5", LINK_SKELETON_CLASS_NAME, className)}
    />
  );
}

function LinkStatusSkeleton({ className }: { className: string }) {
  return <Skeleton className={cn("ml-auto shrink-0", LINK_SKELETON_CLASS_NAME, className)} />;
}

// The highlight bleeds into the padding of the card, so that a row stays aligned with the label
// above it.
const LINK_ROW_BOX_CLASS_NAME =
  "-mx-1.5 flex min-w-0 flex-1 gap-x-2 rounded-md px-1.5 py-1.5 text-sm outline-none [&>svg]:size-4";

const LINK_ROW_HIGHLIGHT_CLASS_NAME =
  "hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50";

const SIGNALED_LINK_ROW_CLASS_NAME = "bg-foreground/10 hover:bg-foreground/15";

function LinkRow({
  url,
  className,
  children,
  ...anchorProps
}: { url: string } & ComponentProps<"a">) {
  return (
    <a
      {...anchorProps}
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        LINK_ROW_BOX_CLASS_NAME,
        LINK_ROW_HIGHLIGHT_CLASS_NAME,
        "flex-wrap items-center gap-y-0.5 font-medium",
        className,
      )}
    >
      {children}
    </a>
  );
}

function JiraIssueRow({
  url,
  issueKey,
  signals,
  ...anchorProps
}: { url: string; issueKey: string; signals: Signal[] } & ComponentProps<"a">) {
  const { data: issue, isPending } = useJiraIssue(new URL(url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  const isUnavailable = !isPending && !isAvailable;
  const isSignaled = signals.length > 0;
  return (
    <LinkRow
      {...anchorProps}
      url={url}
      aria-busy={isPending}
      className={cn(isSignaled && SIGNALED_LINK_ROW_CLASS_NAME)}
    >
      <LinkServiceIcon service="jira" />
      <LinkLabel>{issueKey}</LinkLabel>
      {isPending && (
        <>
          <LinkStatusSkeleton className="w-9" />
          <LinkSecondaryTextSkeleton className="max-w-64" />
        </>
      )}
      {isUnavailable && (
        <>
          <UnavailableLinkStatus />
          <LinkSecondaryText>{formatLinkAddress(url)}</LinkSecondaryText>
        </>
      )}
      {isAvailable && (
        <>
          <LinkStatus className={JIRA_STATUS_CATEGORY_CLASS_NAMES[issue.status.category]}>
            {issue.status.name}
          </LinkStatus>
          <LinkSecondaryText>{issue.summary}</LinkSecondaryText>
        </>
      )}
      {isSignaled && <LinkSignals signals={signals} />}
    </LinkRow>
  );
}

function GithubPullRequestRow({
  url,
  reference,
  signals,
  ...anchorProps
}: {
  url: string;
  reference: GithubPullRequestReference;
  signals: Signal[];
} & ComponentProps<"a">) {
  const { data: pullRequest, isPending } = useGithubPullRequest(reference);
  const repositoryAndNumber = `${reference.repository}#${reference.number}`;
  const part = findGithubPullRequestPart(url);
  const repositoryNumberAndPart =
    part === null
      ? repositoryAndNumber
      : `${repositoryAndNumber} · ${GITHUB_PULL_REQUEST_PART_LABELS[part]}`;
  const isAvailable = pullRequest !== undefined && pullRequest !== null;
  const isUnavailable = !isPending && !isAvailable;
  const isSignaled = signals.length > 0;
  return (
    <LinkRow
      {...anchorProps}
      url={url}
      aria-busy={isPending}
      className={cn(isSignaled && SIGNALED_LINK_ROW_CLASS_NAME)}
    >
      <LinkServiceIcon service="github" />
      <LinkLabel>{repositoryNumberAndPart}</LinkLabel>
      {isPending && (
        <>
          <LinkStatusSkeleton className="w-12" />
          <LinkSecondaryTextSkeleton className="max-w-48" />
        </>
      )}
      {isUnavailable && (
        <>
          <UnavailableLinkStatus />
          <LinkSecondaryText>{formatLinkAddress(url)}</LinkSecondaryText>
        </>
      )}
      {isAvailable && (
        <>
          <LinkStatus className={GITHUB_PULL_REQUEST_STATUS_CLASS_NAMES[pullRequest.status]}>
            {GITHUB_PULL_REQUEST_STATUS_LABELS[pullRequest.status]}
          </LinkStatus>
          <LinkSecondaryText>{pullRequest.title}</LinkSecondaryText>
        </>
      )}
      {isSignaled && <LinkSignals signals={signals} />}
    </LinkRow>
  );
}

function RecognizedLinkRow({
  link,
  ...anchorProps
}: { link: RecognizedLink } & ComponentProps<"a">) {
  return (
    <LinkRow {...anchorProps} url={link.url}>
      <RecognizedLinkIconAndLabel link={link} />
      <LinkSecondaryText>{link.details ?? formatLinkAddress(link.url)}</LinkSecondaryText>
    </LinkRow>
  );
}

function UnrecognizedLinkRow({ url, ...anchorProps }: { url: string } & ComponentProps<"a">) {
  const { data: page } = useLinkPage(url);
  const title = page?.title ?? null;
  return (
    <LinkRow {...anchorProps} url={url}>
      <LinkIconAndLabel url={url} />
      {/* A link without a title already has its address as its label. */}
      {title !== null && <LinkSecondaryText>{formatLinkAddress(url)}</LinkSecondaryText>}
    </LinkRow>
  );
}

function AddLinkRow({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className={cn(
        LINK_ROW_BOX_CLASS_NAME,
        LINK_ROW_HIGHLIGHT_CLASS_NAME,
        "items-center text-muted-foreground/70 hover:text-foreground",
      )}
      onClick={onClick}
    >
      <IconPlus aria-hidden />
      {m.link_add()}
    </button>
  );
}

function NewLink({
  taskId,
  isAdding,
  onIsAddingChange,
}: {
  taskId: number;
  isAdding: boolean;
  onIsAddingChange: (isAdding: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: (url: string) => addLink(taskId, url),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.link_add_failed()),
    onSettled: () => onIsAddingChange(false),
  });
  return (
    <li className="flex min-w-0">
      {isAdding ? (
        <LinkUrlField
          url=""
          placeholder={m.link_add()}
          className={LINK_ROW_BOX_CLASS_NAME}
          onSave={add.mutate}
          onCancel={() => onIsAddingChange(false)}
        />
      ) : (
        <AddLinkRow onClick={() => onIsAddingChange(true)} />
      )}
    </li>
  );
}

type LinkUrlChange = { url: string; newUrl: string };

function LinkItem({
  taskId,
  url,
  isEditing,
  hasPreview,
  onStartEditing,
  onStopEditing,
  onUpdate,
  children,
}: {
  taskId: number;
  url: string;
  isEditing: boolean;
  hasPreview: boolean;
  onStartEditing: () => void;
  onStopEditing: () => void;
  onUpdate: (change: LinkUrlChange) => void;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const startsEditingOnMenuClose = useRef(false);
  const remove = useMutation({
    mutationFn: () => removeLink(taskId, url),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.link_delete_failed()),
  });
  const row = <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>;
  return (
    <li className="flex min-w-0">
      <ContextMenu>
        {isEditing && (
          <LinkUrlField
            url={url}
            className={LINK_ROW_BOX_CLASS_NAME}
            onSave={(newUrl) => onUpdate({ url, newUrl })}
            onCancel={onStopEditing}
          />
        )}
        {!isEditing && hasPreview && <LinkPreview url={url}>{row}</LinkPreview>}
        {!isEditing && !hasPreview && row}
        <ContextMenuContent
          onCloseAutoFocus={(event) => {
            // A closing menu gives the focus back to what had it before, which would take it from
            // the field: the editing waits for it.
            if (startsEditingOnMenuClose.current) {
              startsEditingOnMenuClose.current = false;
              event.preventDefault();
              onStartEditing();
            }
          }}
        >
          <ContextMenuItem onSelect={() => copyLink(url)}>
            <IconCopy aria-hidden />
            {m.action_copy()}
          </ContextMenuItem>
          <ContextMenuItem
            onSelect={() => {
              startsEditingOnMenuClose.current = true;
            }}
          >
            <IconPencil aria-hidden />
            {m.action_edit()}
          </ContextMenuItem>
          <ContextMenuItem variant="destructive" onSelect={() => remove.mutate()}>
            <IconTrash aria-hidden />
            {m.action_delete()}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
    </li>
  );
}

function findJiraIssueLinks(urls: string[]): { url: string; issueKey: string }[] {
  return urls.flatMap((url) => {
    const issueKey = findJiraIssueKey(url);
    return issueKey === null ? [] : [{ url, issueKey }];
  });
}

function findGithubPullRequestLinks(
  urls: string[],
): { url: string; reference: GithubPullRequestReference }[] {
  return urls.flatMap((url) => {
    const reference = findGithubPullRequest(url);
    return reference === null ? [] : [{ url, reference }];
  });
}

export function TaskLinks({
  taskId,
  links,
  signals,
  isAdding,
  onIsAddingChange,
}: {
  taskId: number;
  links: string[];
  signals: Signal[];
  isAdding: boolean;
  onIsAddingChange: (isAdding: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [editedUrl, setEditedUrl] = useState<string | null>(null);
  const isJiraEnabled = useIsIntegrationEnabled("jira");
  const isGithubEnabled = useIsIntegrationEnabled("github");
  const update = useMutation({
    mutationFn: ({ url, newUrl }: LinkUrlChange) => updateLink(taskId, url, newUrl),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) =>
      toast.error(error instanceof DuplicateLinkError ? m.link_duplicate() : m.link_edit_failed()),
    onSettled: () => setEditedUrl(null),
  });
  const sortedLinks = sortLinks(links);
  const jiraIssueLinks = isJiraEnabled ? findJiraIssueLinks(sortedLinks) : [];
  const githubPullRequestLinks = isGithubEnabled ? findGithubPullRequestLinks(sortedLinks) : [];
  const readUrls = [...jiraIssueLinks, ...githubPullRequestLinks].map(({ url }) => url);
  const otherUrls = sortedLinks.filter((url) => !readUrls.includes(url));
  // A preview opens over the rows next to its link, where a field would be typed in.
  const hasPreview = editedUrl === null && !isAdding;

  function findSignalsOf(url: string): Signal[] {
    return signals.filter((signal) => signal.url === url);
  }

  function linkItemProps(url: string) {
    return {
      taskId,
      url,
      isEditing: url === editedUrl,
      hasPreview,
      onStartEditing: () => setEditedUrl(url),
      onStopEditing: () => setEditedUrl(null),
      onUpdate: update.mutate,
    };
  }

  return (
    <ul aria-label={m.label_links()} className="flex min-w-0 flex-col gap-1">
      {jiraIssueLinks.map(({ url, issueKey }) => (
        <LinkItem key={url} {...linkItemProps(url)}>
          <JiraIssueRow url={url} issueKey={issueKey} signals={findSignalsOf(url)} />
        </LinkItem>
      ))}
      {githubPullRequestLinks.map(({ url, reference }) => (
        <LinkItem key={url} {...linkItemProps(url)}>
          <GithubPullRequestRow url={url} reference={reference} signals={findSignalsOf(url)} />
        </LinkItem>
      ))}
      {otherUrls.map((url) => {
        const recognizedLink = recognizeLink(url);
        return (
          <LinkItem key={url} {...linkItemProps(url)}>
            {recognizedLink === null ? (
              <UnrecognizedLinkRow url={url} />
            ) : (
              <RecognizedLinkRow link={recognizedLink} />
            )}
          </LinkItem>
        );
      })}
      <NewLink taskId={taskId} isAdding={isAdding} onIsAddingChange={onIsAddingChange} />
    </ul>
  );
}
