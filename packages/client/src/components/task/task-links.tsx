import {
  findGithubPullRequest,
  findJiraIssueKey,
  type GithubPullRequestReference,
} from "@hopla/backend/link-addresses";
import {
  type TablerIcon,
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
import { LinkBadge, LinkBadgeLabel } from "@/components/task/task-link-badge";
import { LinkServiceIcon, WebIcon } from "@/components/task/task-link-icon";
import { LinkPreview } from "@/components/task/task-link-preview";
import { LinkUrlField } from "@/components/task/task-link-url-field";
import { SignalDot } from "@/components/task/task-signal-dot";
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
  type TaskDetails,
  updateLink,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import {
  describeGithubChecks,
  GITHUB_PULL_REQUEST_PART_LABELS,
  type GithubChecksState,
  useGithubPullRequest,
} from "@/lib/github-pull-requests";
import { useJiraIssue } from "@/lib/jira-issues";
import { useLinkPage } from "@/lib/link-pages";
import { describeLinkStatus, type LinkStatus } from "@/lib/link-statuses";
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

function SignaledLinkLabel({ children }: { children: string }) {
  return (
    <>
      <span className="min-w-0 flex-1 truncate font-semibold">{children}</span>
      <SignalDot />
    </>
  );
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

// A line under the label of a row starts where the label does, after the width of the icon and
// of its gap.
const LINK_LINE_UNDER_LABEL_CLASS_NAME = "ml-6 min-w-0 basis-full";

function LinkSecondaryText({ children }: { children: string }) {
  return (
    <span
      className={cn(
        LINK_LINE_UNDER_LABEL_CLASS_NAME,
        "truncate text-xs font-normal text-muted-foreground",
      )}
    >
      {children}
    </span>
  );
}

// The badges of a row wrap, so that the signals of a link all show whatever their number.
function LinkBadges({ children }: { children: ReactNode }) {
  return (
    <span className={cn(LINK_LINE_UNDER_LABEL_CLASS_NAME, "mt-1 flex flex-wrap gap-1")}>
      {children}
    </span>
  );
}

function DescribedLinkBadge({
  label,
  className,
  Icon,
}: {
  label: string;
  className: string;
  Icon: TablerIcon;
}) {
  return (
    <LinkBadge>
      <Icon className={className} aria-hidden />
      <LinkBadgeLabel>{label}</LinkBadgeLabel>
    </LinkBadge>
  );
}

function LinkStatusBadge({ status }: { status: LinkStatus }) {
  return <DescribedLinkBadge {...describeLinkStatus(status)} />;
}

function UnavailableLinkBadge() {
  return <LinkBadge className="text-muted-foreground">{m.link_unavailable()}</LinkBadge>;
}

function NewCommentBadge() {
  return (
    <LinkBadge>
      <IconMessageCircle aria-hidden />
      {m.label_new_comment()}
    </LinkBadge>
  );
}

function ChecksBadge({ state }: { state: GithubChecksState }) {
  return <DescribedLinkBadge {...describeGithubChecks(state)} />;
}

// A row is highlighted with the default color of a skeleton, which would hide it.
export const LINK_SKELETON_CLASS_NAME = "bg-muted-foreground/20";

// The skeleton has a line of its own: with its maximum width as the item of the row, it would fit
// next to the label and squeeze it, instead of wrapping under it.
function LinkSecondaryTextSkeleton() {
  return (
    // As tall as the line of text it stands for, so that the row keeps its height once it is read.
    <span className={cn(LINK_LINE_UNDER_LABEL_CLASS_NAME, "py-0.5")}>
      <Skeleton className={cn("h-3 max-w-56", LINK_SKELETON_CLASS_NAME)} />
    </span>
  );
}

function LinkStatusBadgeSkeleton() {
  // As tall as the badge it stands for, so that the row keeps its height once it is read.
  return <Skeleton className={cn("h-5 w-20 rounded-4xl", LINK_SKELETON_CLASS_NAME)} />;
}

// The highlight bleeds into the padding of the card, so that a row stays aligned with the label
// above it.
const LINK_ROW_BOX_CLASS_NAME =
  "-mx-1.5 flex min-w-0 flex-1 gap-x-2 rounded-md px-1.5 py-1.5 text-sm outline-none [&>svg]:size-4";

const LINK_ROW_HIGHLIGHT_CLASS_NAME =
  "hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50";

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

type ReadLinkPage = { summary: string; status: LinkStatus };

// The status the synchronization observed is the one the signals of the link come from: the one
// read with the page only stands in for it until the link is observed. A page that cannot be read
// any longer leaves its observation as it was, which would show a status that no longer holds.
function ReadLinkStatusBadge({
  isPending,
  page,
  observedStatus,
}: {
  isPending: boolean;
  page: ReadLinkPage | null;
  observedStatus: LinkStatus | undefined;
}) {
  if (!isPending && page === null) {
    return <UnavailableLinkBadge />;
  }
  const status = observedStatus ?? page?.status;
  if (status === undefined) {
    return <LinkStatusBadgeSkeleton />;
  }
  return <LinkStatusBadge status={status} />;
}

function ReadLinkRow({
  url,
  service,
  label,
  isPending,
  page,
  observedStatus,
  signals,
  ...anchorProps
}: {
  url: string;
  service: LinkStatus["service"];
  label: string;
  isPending: boolean;
  // Null when the page of the link cannot be read.
  page: ReadLinkPage | null;
  observedStatus: LinkStatus | undefined;
  signals: Signal[];
} & ComponentProps<"a">) {
  const hasNewComment = signals.some((signal) => signal.kind === "comments");
  const checksSignal = signals.find((signal) => signal.kind === "checks");
  return (
    <LinkRow {...anchorProps} url={url} aria-busy={isPending}>
      <LinkServiceIcon service={service} />
      {signals.length > 0 ? (
        <SignaledLinkLabel>{label}</SignaledLinkLabel>
      ) : (
        <LinkLabel>{label}</LinkLabel>
      )}
      {isPending ? (
        <LinkSecondaryTextSkeleton />
      ) : (
        <LinkSecondaryText>{page?.summary ?? formatLinkAddress(url)}</LinkSecondaryText>
      )}
      <LinkBadges>
        <ReadLinkStatusBadge isPending={isPending} page={page} observedStatus={observedStatus} />
        {hasNewComment && <NewCommentBadge />}
        {checksSignal !== undefined && <ChecksBadge state={checksSignal.value.state} />}
      </LinkBadges>
    </LinkRow>
  );
}

function JiraIssueRow({
  url,
  issueKey,
  observedStatus,
  signals,
  ...anchorProps
}: {
  url: string;
  issueKey: string;
  observedStatus: LinkStatus | undefined;
  signals: Signal[];
} & ComponentProps<"a">) {
  const { data: issue, isPending } = useJiraIssue(new URL(url).hostname, issueKey);
  const isAvailable = issue !== undefined && issue !== null;
  return (
    <ReadLinkRow
      {...anchorProps}
      url={url}
      service="jira"
      label={issueKey}
      isPending={isPending}
      page={
        isAvailable
          ? { summary: issue.summary, status: { service: "jira", ...issue.status } }
          : null
      }
      observedStatus={observedStatus}
      signals={signals}
    />
  );
}

function GithubPullRequestRow({
  url,
  reference,
  observedStatus,
  signals,
  ...anchorProps
}: {
  url: string;
  reference: GithubPullRequestReference;
  observedStatus: LinkStatus | undefined;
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
  return (
    <ReadLinkRow
      {...anchorProps}
      url={url}
      service="github"
      label={repositoryNumberAndPart}
      isPending={isPending}
      page={
        isAvailable
          ? {
              summary: pullRequest.title,
              status: { service: "github", status: pullRequest.status },
            }
          : null
      }
      observedStatus={observedStatus}
      signals={signals}
    />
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
  observedStatus,
  isEditing,
  hasPreview,
  onStartEditing,
  onStopEditing,
  onUpdate,
  children,
}: {
  taskId: number;
  url: string;
  observedStatus?: LinkStatus;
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
        {!isEditing && hasPreview && (
          <LinkPreview url={url} observedStatus={observedStatus}>
            {row}
          </LinkPreview>
        )}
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
  linkStatuses,
  signals,
  isAdding,
  onIsAddingChange,
}: {
  taskId: number;
  links: string[];
  linkStatuses: TaskDetails["linkStatuses"];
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

  function findObservedStatusOf(url: string): LinkStatus | undefined {
    return linkStatuses.find((linkStatus) => linkStatus.url === url)?.status;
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
      {jiraIssueLinks.map(({ url, issueKey }) => {
        const observedStatus = findObservedStatusOf(url);
        return (
          <LinkItem key={url} {...linkItemProps(url)} observedStatus={observedStatus}>
            <JiraIssueRow
              url={url}
              issueKey={issueKey}
              observedStatus={observedStatus}
              signals={findSignalsOf(url)}
            />
          </LinkItem>
        );
      })}
      {githubPullRequestLinks.map(({ url, reference }) => {
        const observedStatus = findObservedStatusOf(url);
        return (
          <LinkItem key={url} {...linkItemProps(url)} observedStatus={observedStatus}>
            <GithubPullRequestRow
              url={url}
              reference={reference}
              observedStatus={observedStatus}
              signals={findSignalsOf(url)}
            />
          </LinkItem>
        );
      })}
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
