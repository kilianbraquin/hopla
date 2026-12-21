import { IconCopy, IconPencil, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useRef, useState, type ReactNode } from "react";
import { toast } from "sonner";
import { LinkPreview } from "@/components/task/task-link-preview";
import { LinkUrlField } from "@/components/task/task-link-url-field";
import { OTHER_LINK_BOX_CLASS_NAME, OtherLinkRow } from "@/components/task/task-other-links";
import { PANEL_CARD_CLASS_NAME } from "@/components/task/task-panel-card";
import {
  GithubPullRequestLinkCard,
  JiraIssueLinkCard,
  type ReadLinkProps,
} from "@/components/task/task-read-links";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  addLink,
  DuplicateLinkError,
  removeLink,
  type Signal,
  type TaskDetails,
  updateLink,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { isFinalLinkStatus, type LinkStatus } from "@/lib/link-statuses";
import { sortLinks, useReadLinks } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

function copyLink(url: string): void {
  navigator.clipboard.writeText(url).then(
    () => toast.success(m.link_copied()),
    () => toast.error(m.link_copy_failed()),
  );
}

const LINK_FIELD_CARD_CLASS_NAME = cn(
  PANEL_CARD_CLASS_NAME,
  "flex w-full min-w-0 gap-x-2 px-4 py-2.5 text-sm outline-none [&>svg]:size-4",
);

function NewLink({ taskId, onStopAdding }: { taskId: number; onStopAdding: () => void }) {
  const queryClient = useQueryClient();
  const add = useMutation({
    mutationFn: (url: string) => addLink(taskId, url),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.link_add_failed()),
    onSettled: onStopAdding,
  });
  return (
    <LinkUrlField
      url=""
      placeholder={m.link_add()}
      className={LINK_FIELD_CARD_CLASS_NAME}
      onSave={add.mutate}
      onCancel={onStopAdding}
    />
  );
}

// The status read with a page would move its card while the pages load: only the observed one,
// which comes with the task, tells which links go last.
function hasFinalStatus({ observedStatus }: ReadLinkProps): boolean {
  return observedStatus !== undefined && isFinalLinkStatus(observedStatus);
}

function compareReadLinks(firstLink: ReadLinkProps, secondLink: ReadLinkProps): number {
  return Number(hasFinalStatus(firstLink)) - Number(hasFinalStatus(secondLink));
}

type LinkUrlChange = { url: string; newUrl: string };

function LinkItem({
  taskId,
  url,
  observedStatus,
  fieldClassName,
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
  fieldClassName: string;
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
  const link = <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>;
  return (
    <li className="flex min-w-0">
      <ContextMenu>
        {isEditing && (
          <LinkUrlField
            url={url}
            className={fieldClassName}
            onSave={(newUrl) => onUpdate({ url, newUrl })}
            onCancel={onStopEditing}
          />
        )}
        {!isEditing && hasPreview && (
          <LinkPreview url={url} observedStatus={observedStatus}>
            {link}
          </LinkPreview>
        )}
        {!isEditing && !hasPreview && link}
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

export function TaskLinks({
  taskId,
  links,
  linkStatuses,
  signals,
  isAdding,
  onStopAdding,
}: {
  taskId: number;
  links: string[];
  linkStatuses: TaskDetails["linkStatuses"];
  signals: Signal[];
  isAdding: boolean;
  onStopAdding: () => void;
}) {
  const queryClient = useQueryClient();
  const [editedUrl, setEditedUrl] = useState<string | null>(null);
  const update = useMutation({
    mutationFn: ({ url, newUrl }: LinkUrlChange) => updateLink(taskId, url, newUrl),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) =>
      toast.error(error instanceof DuplicateLinkError ? m.link_duplicate() : m.link_edit_failed()),
    onSettled: () => setEditedUrl(null),
  });
  const sortedLinks = sortLinks(links);
  const { jiraIssueLinks, githubPullRequestLinks } = useReadLinks(sortedLinks);
  // A preview opens over the links next to its own, where a field would be typed in.
  const hasPreview = editedUrl === null && !isAdding;

  function readLinkProps(url: string): ReadLinkProps {
    return {
      url,
      observedStatus: linkStatuses.find((linkStatus) => linkStatus.url === url)?.status,
      signals: signals.filter((signal) => signal.url === url),
    };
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

  const readLinks = [
    ...jiraIssueLinks.map(({ url, issueKey }) => {
      const props = readLinkProps(url);
      return { ...props, card: <JiraIssueLinkCard {...props} issueKey={issueKey} /> };
    }),
    ...githubPullRequestLinks.map(({ url, reference }) => {
      const props = readLinkProps(url);
      return { ...props, card: <GithubPullRequestLinkCard {...props} reference={reference} /> };
    }),
  ].toSorted(compareReadLinks);
  const otherUrls = sortedLinks.filter((url) => !readLinks.some((link) => link.url === url));

  return (
    <div className="@container flex min-w-0 flex-col gap-2">
      {isAdding && <NewLink taskId={taskId} onStopAdding={onStopAdding} />}
      {readLinks.length > 0 && (
        <ul className="grid grid-cols-1 items-start gap-2 @lg:grid-cols-2">
          {readLinks.map(({ url, observedStatus, card }) => (
            <LinkItem
              key={url}
              {...linkItemProps(url)}
              observedStatus={observedStatus}
              fieldClassName={LINK_FIELD_CARD_CLASS_NAME}
            >
              {card}
            </LinkItem>
          ))}
        </ul>
      )}
      {otherUrls.length > 0 && (
        <ul className={cn(PANEL_CARD_CLASS_NAME, "flex flex-col px-4 py-1.5")}>
          {otherUrls.map((url) => (
            <LinkItem key={url} {...linkItemProps(url)} fieldClassName={OTHER_LINK_BOX_CLASS_NAME}>
              <OtherLinkRow url={url} />
            </LinkItem>
          ))}
        </ul>
      )}
    </div>
  );
}
