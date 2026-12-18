import { IconCircleMinus, IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { Link } from "react-router";
import { TaskPropertyAddButton } from "@/components/task/task-property-add-button";
import { useTaskTagControls } from "@/components/task/task-tag-controls";
import { Badge } from "@/components/ui/badge";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { Tag, TaskDetails } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

function TaskTagBadge({ tag, onRemove }: { tag: Tag; onRemove: () => void }) {
  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <Badge asChild variant="outline" className="max-w-full [a]:hover:text-foreground">
          <Link to={`/tags/${tag.id}`}>
            <span className="min-w-0 truncate">{tag.name}</span>
          </Link>
        </Badge>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem onSelect={onRemove}>
          <IconCircleMinus aria-hidden />
          {m.tag_remove()}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function TaskTags({ task }: { task: Pick<TaskDetails, "id" | "tags"> }) {
  const { tags, isTagAssigned, toggleTag } = useTaskTagControls(task);
  const assignedTags = tags.filter((tag) => isTagAssigned(tag.id));
  const unassignedTags = tags.filter((tag) => !isTagAssigned(tag.id));
  const hasTags = assignedTags.length > 0;

  return (
    <div
      role="group"
      aria-label={m.label_tags()}
      className={cn(
        "flex min-w-0 flex-wrap items-center gap-1.5",
        // The padding makes a line of badges as tall as the status and the project above it.
        hasTags && "py-1",
      )}
    >
      {assignedTags.map((tag) => (
        <TaskTagBadge key={tag.id} tag={tag} onRemove={() => toggleTag(tag.id)} />
      ))}
      {unassignedTags.length > 0 && (
        <DropdownMenu>
          {hasTags ? (
            <Tooltip>
              {/* The menu gives the focus back to the button when it closes, which would reopen the tooltip. */}
              <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
                <Badge
                  asChild
                  variant="outline"
                  className="w-5 border-dashed bg-transparent px-0 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <DropdownMenuTrigger aria-label={m.tag_add()}>
                    <IconPlus aria-hidden />
                  </DropdownMenuTrigger>
                </Badge>
              </TooltipTrigger>
              <TooltipContent>{m.tag_add()}</TooltipContent>
            </Tooltip>
          ) : (
            <DropdownMenuTrigger asChild>
              <TaskPropertyAddButton>{m.tag_add()}</TaskPropertyAddButton>
            </DropdownMenuTrigger>
          )}
          <DropdownMenuContent className="w-auto max-w-72 min-w-44">
            {unassignedTags.map((tag) => (
              <DropdownMenuItem key={tag.id} onSelect={() => toggleTag(tag.id)}>
                <span className="min-w-0 truncate">{tag.name}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      )}
    </div>
  );
}
