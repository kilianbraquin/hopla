import { IconCopy, IconPencil, IconPlus, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type ComponentType, type ReactNode, useRef, useState } from "react";
import { toast } from "sonner";
import { MoreActionsMenu } from "@/components/more-actions-menu";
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
import { DropdownMenuItem } from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  addLink,
  DuplicateLinkError,
  NotFoundError,
  removeLink,
  type TaskDetails,
  updateLink,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { sortLinks } from "@/lib/links";
import { showUndoToast } from "@/lib/undo-toast";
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

async function updateOrAddLink(taskId: number, { url, newUrl }: LinkUrlChange): Promise<void> {
  try {
    await updateLink(taskId, url, newUrl);
  } catch (error) {
    if (!(error instanceof NotFoundError)) {
      throw error;
    }
    // An agent removed the link while its address was edited.
    await addLink(taskId, newUrl);
  }
}

function LinkMenuItems({
  url,
  MenuItem,
  onEdit,
  onDelete,
}: {
  url: string;
  MenuItem: ComponentType<{
    variant?: "destructive";
    onSelect: () => void;
    children: ReactNode;
  }>;
  onEdit: () => void;
  onDelete: () => void;
}) {
  return (
    <>
      <MenuItem onSelect={() => copyLink(url)}>
        <IconCopy aria-hidden />
        {m.action_copy()}
      </MenuItem>
      <MenuItem onSelect={onEdit}>
        <IconPencil aria-hidden />
        {m.action_edit()}
      </MenuItem>
      <MenuItem variant="destructive" onSelect={onDelete}>
        <IconTrash aria-hidden />
        {m.action_delete()}
      </MenuItem>
    </>
  );
}

function LinkItem({
  taskId,
  url,
  hasTooltip,
  onStartEditing,
  children,
}: {
  taskId: number;
  url: string;
  hasTooltip: boolean;
  onStartEditing: () => void;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const isEditChosen = useRef(false);
  const remove = useMutation({
    mutationFn: () => removeLink(taskId, url),
    onSuccess: () => {
      showUndoToast(queryClient, {
        message: m.link_deleted(),
        undo: () => addLink(taskId, url),
      });
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.link_delete_failed()),
  });

  const menuItemsProps = {
    url,
    onEdit: () => {
      isEditChosen.current = true;
    },
    onDelete: () => remove.mutate(),
  };

  // A closing menu gives the focus back to what had it before, which would take it from the field:
  // the editing waits for it.
  function startEditingIfChosen(event: Event) {
    if (isEditChosen.current) {
      isEditChosen.current = false;
      event.preventDefault();
      onStartEditing();
    }
  }

  return (
    <li className="group/link relative hover:bg-muted has-aria-expanded:bg-muted has-[button:focus-visible]:bg-muted">
      <ContextMenu>
        {/* It would stay open over the link above, or over what adds a link, while the pointer goes
            there through it. */}
        <Tooltip disableHoverableContent>
          <TooltipTrigger asChild>
            <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
          </TooltipTrigger>
          {hasTooltip && <TooltipContent className="break-all">{url}</TooltipContent>}
        </Tooltip>
        <ContextMenuContent onCloseAutoFocus={startEditingIfChosen}>
          <LinkMenuItems {...menuItemsProps} MenuItem={ContextMenuItem} />
        </ContextMenuContent>
      </ContextMenu>
      {/* Beside the link, as a link cannot hold a button. It fades the end of a long title that goes
          under it, and lets the clicks around the button through to the link. */}
      <span className="pointer-events-none absolute top-2 right-2.5 flex bg-linear-to-l from-muted from-70% to-transparent pl-8 opacity-0 *:pointer-events-auto group-hover/link:opacity-100 has-focus-visible:opacity-100 has-aria-expanded:opacity-100 pointer-coarse:bg-none pointer-coarse:opacity-60">
        <MoreActionsMenu
          buttonSize="icon-xs"
          align="end"
          hasTooltip={hasTooltip}
          buttonClassName="hover:bg-foreground/10! aria-expanded:bg-foreground/10!"
          onCloseAutoFocus={startEditingIfChosen}
        >
          <LinkMenuItems {...menuItemsProps} MenuItem={DropdownMenuItem} />
        </MoreActionsMenu>
      </span>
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
    mutationFn: (change: LinkUrlChange) => updateOrAddLink(task.id, change),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) =>
      toast.error(error instanceof DuplicateLinkError ? m.link_duplicate() : m.link_edit_failed()),
    // Another link can be edited while this one is saved: closing its field would lose what is typed.
    onSettled: (_data, _error, { url }) =>
      setEditedUrl((currentEditedUrl) => (currentEditedUrl === url ? null : currentEditedUrl)),
  });
  const isReplacementOfEditedLinkListed =
    update.isPending &&
    update.variables.url === editedUrl &&
    task.links.includes(update.variables.newUrl);
  // The link being edited stays listed when an agent removes it, so that what is typed in its field
  // is not lost, until the link that replaces it is listed.
  const isEditedLinkRemovedElsewhere =
    editedUrl !== null && !task.links.includes(editedUrl) && !isReplacementOfEditedLinkListed;
  const sortedLinks = sortLinks(
    isEditedLinkRemovedElsewhere ? [...task.links, editedUrl] : task.links,
  );
  const readLinks = useReadLinksOfEnabledIntegrations(sortedLinks);
  // A tooltip opens over the links next to its own, where a field would be typed in.
  const hasTooltip = editedUrl === null && !isAdding;

  function renderLinkFieldOrItem(url: string, row: ReactNode) {
    if (url === editedUrl) {
      return (
        <li key={url}>
          <LinkUrlField
            url={url}
            onSave={(newUrl) => update.mutate({ url, newUrl })}
            onCancel={() => setEditedUrl(null)}
          />
        </li>
      );
    }
    return (
      <LinkItem
        key={url}
        taskId={task.id}
        url={url}
        hasTooltip={hasTooltip}
        onStartEditing={() => setEditedUrl(url)}
      >
        {row}
      </LinkItem>
    );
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
            return renderLinkFieldOrItem(url, renderRow({ observedStatus, observedChecks }));
          })}
          {otherUrls.map((url) => renderLinkFieldOrItem(url, <OtherLinkRow url={url} />))}
        </ul>
      )}
    </>
  );
}
