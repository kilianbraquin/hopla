import { IconCopy, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type ReactNode, useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { SynchronizationButton } from "@/components/synchronization-button";
import { LinkUrlField } from "@/components/task/task-link-url-field";
import { OtherLinkRow } from "@/components/task/task-other-link-row";
import { PANEL_CARD_CLASS_NAME } from "@/components/task/task-panel-card";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  addLink,
  DuplicateLinkError,
  removeLink,
  type Signal,
  type TaskDetails,
  updateLink,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useInbox } from "@/lib/inbox";
import { sortLinks } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

function copyLink(url: string): void {
  navigator.clipboard.writeText(url).then(
    () => toast.success(m.link_copied()),
    () => toast.error(m.link_copy_failed()),
  );
}

export function NewLink({
  taskId,
  className,
  onStopAdding,
}: {
  taskId: number;
  className: string;
  onStopAdding: () => void;
}) {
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
      className={className}
      onSave={add.mutate}
      onCancel={onStopAdding}
    />
  );
}

type LinkUrlChange = { url: string; newUrl: string };

function LinkItem({
  taskId,
  url,
  isEditing,
  hasTooltip,
  onStartEditing,
  onStopEditing,
  onUpdate,
  children,
}: {
  taskId: number;
  url: string;
  isEditing: boolean;
  hasTooltip: boolean;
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
    <li>
      <ContextMenu>
        {isEditing && (
          <LinkUrlField
            url={url}
            className="ring-inset"
            onSave={(newUrl) => onUpdate({ url, newUrl })}
            onCancel={onStopEditing}
          />
        )}
        {!isEditing && hasTooltip && (
          <Tooltip>
            <TooltipTrigger asChild>{link}</TooltipTrigger>
            <TooltipContent className="break-all">{url}</TooltipContent>
          </Tooltip>
        )}
        {!isEditing && !hasTooltip && link}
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

function AddLinkButton({ onClick }: { onClick: () => void }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.link_add()}
          className="text-muted-foreground"
          onClick={onClick}
        >
          <IconPlus aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.link_add()}</TooltipContent>
    </Tooltip>
  );
}

export function TaskLinks({ task, signals }: { task: TaskDetails; signals: Signal[] }) {
  const inbox = useInbox();
  const headingId = useId();
  const [isAdding, setIsAdding] = useState(false);
  const queryClient = useQueryClient();
  const [editedUrl, setEditedUrl] = useState<string | null>(null);
  const update = useMutation({
    mutationFn: ({ url, newUrl }: LinkUrlChange) => updateLink(task.id, url, newUrl),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) =>
      toast.error(error instanceof DuplicateLinkError ? m.link_duplicate() : m.link_edit_failed()),
    // Another link can be edited while this one is saved: closing its field would lose what is typed.
    onSettled: (_data, _error, { url }) =>
      setEditedUrl((currentEditedUrl) => (currentEditedUrl === url ? null : currentEditedUrl)),
  });
  const sortedLinks = sortLinks(task.links);
  const readLinks = useReadLinksOfEnabledIntegrations(sortedLinks);
  // A tooltip opens over the links next to its own, where a field would be typed in.
  const hasTooltip = editedUrl === null && !isAdding;

  function linkItemProps(url: string) {
    return {
      taskId: task.id,
      url,
      isEditing: url === editedUrl,
      hasTooltip,
      onStartEditing: () => setEditedUrl(url),
      onStopEditing: () => setEditedUrl(null),
      onUpdate: update.mutate,
    };
  }

  const otherUrls = sortedLinks.filter((url) => !readLinks.some((link) => link.url === url));
  // The synchronization reads the links of the active tasks alone.
  const hasSynchronizedLinks = task.archivedAt === null && readLinks.length > 0;
  const readIntegrationIds = [...new Set(readLinks.map(({ integrationId }) => integrationId))];

  // The field stays open when the last link is removed from elsewhere, so that what is typed in it
  // is not lost.
  if (sortedLinks.length === 0 && !isAdding) {
    return null;
  }

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col gap-2">
      {/* The label starts where the content of the rows does, after the border of the list and their
          padding. The buttons stand inside their ghost box: the header is closer to the edge on
          their side, which lines their icons up with that content too. */}
      <div className="-mb-1 flex h-8 items-center justify-between gap-2 pr-2 pl-4.25">
        <h2 id={headingId} className="text-sm text-muted-foreground">
          {m.label_links()}
        </h2>
        <div className="flex items-center">
          {inbox !== undefined && hasSynchronizedLinks && (
            <SynchronizationButton
              synchronization={inbox.synchronization}
              integrationIds={readIntegrationIds}
            />
          )}
          <AddLinkButton onClick={() => setIsAdding(true)} />
        </div>
      </div>
      {isAdding && (
        <NewLink
          taskId={task.id}
          className={PANEL_CARD_CLASS_NAME}
          onStopAdding={() => setIsAdding(false)}
        />
      )}
      {sortedLinks.length > 0 && (
        <ul className={cn(PANEL_CARD_CLASS_NAME, "divide-y overflow-hidden")}>
          {readLinks.map(({ url, renderRow }) => {
            const observedStatus = task.linkStatuses.find(
              (linkStatus) => linkStatus.url === url,
            )?.status;
            const observedChecks = task.linkChecks.find(
              (linkChecks) => linkChecks.url === url,
            )?.checks;
            return (
              <LinkItem key={url} {...linkItemProps(url)}>
                {renderRow({
                  observedStatus,
                  observedChecks,
                  signals: signals.filter((signal) => signal.url === url),
                })}
              </LinkItem>
            );
          })}
          {otherUrls.map((url) => (
            <LinkItem key={url} {...linkItemProps(url)}>
              <OtherLinkRow url={url} />
            </LinkItem>
          ))}
        </ul>
      )}
    </section>
  );
}
