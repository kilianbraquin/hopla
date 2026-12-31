import { IconCopy, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { NoLinkIcon } from "@/components/task/task-link-icon";
import { LinkUrlField } from "@/components/task/task-link-url-field";
import { OtherLinkRow } from "@/components/task/task-other-link-row";
import { TaskPropertyRow } from "@/components/task/task-property-row";
import {
  PROPERTY_TEXT_FIELD_CLASS_NAME,
  PROPERTY_TRIGGER_CLASS_NAME,
  TaskPropertyActionIcon,
  TaskPropertyPlaceholder,
} from "@/components/task/task-property-trigger";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { addLink, DuplicateLinkError, removeLink, type TaskDetails, updateLink } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { sortLinks } from "@/lib/links";
import { m } from "@/paraglide/messages.js";

function copyLink(url: string): void {
  navigator.clipboard.writeText(url).then(
    () => toast.success(m.link_copied()),
    () => toast.error(m.link_copy_failed()),
  );
}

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
      className={PROPERTY_TEXT_FIELD_CLASS_NAME}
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

function AddLinkTrigger({ hasLinks, onClick }: { hasLinks: boolean; onClick: () => void }) {
  if (hasLinks) {
    return (
      <button type="button" className={PROPERTY_TRIGGER_CLASS_NAME} onClick={onClick}>
        <TaskPropertyPlaceholder icon={<IconPlus className="size-4" aria-hidden />}>
          {m.link_add()}
        </TaskPropertyPlaceholder>
      </button>
    );
  }
  return (
    <button
      type="button"
      aria-label={m.link_add_current({ links: m.no_link() })}
      className={PROPERTY_TRIGGER_CLASS_NAME}
      onClick={onClick}
    >
      <TaskPropertyPlaceholder icon={<NoLinkIcon />}>{m.no_link()}</TaskPropertyPlaceholder>
      <TaskPropertyActionIcon Icon={IconPlus} />
    </button>
  );
}

export function TaskLinks({ task }: { task: TaskDetails }) {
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
  const hasLinks = sortedLinks.length > 0;

  return (
    <>
      <TaskPropertyRow label={m.label_links()}>
        {isAdding ? (
          <NewLink taskId={task.id} onStopAdding={() => setIsAdding(false)} />
        ) : (
          <AddLinkTrigger hasLinks={hasLinks} onClick={() => setIsAdding(true)} />
        )}
      </TaskPropertyRow>
      {hasLinks && (
        // The last of the card, whose padding the bottom margin makes up for.
        <ul aria-label={m.label_links()} className="mt-1 -mb-2 divide-y border-t">
          {readLinks.map(({ url, renderRow }) => {
            const observedStatus = task.linkStatuses.find(
              (linkStatus) => linkStatus.url === url,
            )?.status;
            const observedChecks = task.linkChecks.find(
              (linkChecks) => linkChecks.url === url,
            )?.checks;
            return (
              <LinkItem key={url} {...linkItemProps(url)}>
                {renderRow({ observedStatus, observedChecks })}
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
    </>
  );
}
