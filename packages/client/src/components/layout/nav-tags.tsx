import { IconPlus } from "@tabler/icons-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useParams } from "react-router";
import { toast } from "sonner";
import { SortableSidebarMenu } from "@/components/layout/sortable-sidebar-menu";
import { NewTagDialog } from "@/components/new-tag-dialog";
import { TagContextMenu } from "@/components/tag-context-menu";
import { TagIcon } from "@/components/tag-icon";
import {
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupLabel,
  SidebarMenuBadge,
  SidebarMenuButton,
  useSidebar,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { moveTag, type Tag } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { tagsQueryOptions } from "@/lib/tags";
import { m } from "@/paraglide/messages.js";

function useMoveTag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ tag, position }: { tag: Tag; position: number }) => moveTag(tag.id, position),
    onMutate: async ({ tag, position }) => {
      await queryClient.cancelQueries(tagsQueryOptions);
      queryClient.setQueryData(tagsQueryOptions.queryKey, (tags) =>
        tags?.filter((candidate) => candidate.id !== tag.id).toSpliced(position, 0, tag),
      );
    },
    onError: () => toast.error(m.tag_move_failed()),
    // The tags of a task follow the order of the tags: every task read before the move is stale.
    onSettled: () => invalidateDatabaseQueries(queryClient),
  });
}

export function NavTags() {
  const { tagId } = useParams();
  const { setOpenMobile } = useSidebar();
  const { data: tags = [] } = useQuery(tagsQueryOptions);
  const [isNewTagOpen, setIsNewTagOpen] = useState(false);
  const moveTag = useMoveTag();

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>{m.label_tags()}</SidebarGroupLabel>
      <Tooltip>
        <TooltipTrigger asChild>
          {/* The offset centers the icon under the one of the new task button. */}
          <SidebarGroupAction
            className="right-4"
            aria-label={m.tag_create()}
            onClick={() => setIsNewTagOpen(true)}
          >
            <IconPlus aria-hidden />
          </SidebarGroupAction>
        </TooltipTrigger>
        <TooltipContent side="right">{m.tag_create()}</TooltipContent>
      </Tooltip>
      <SortableSidebarMenu
        items={tags}
        onMove={(tag, position) => moveTag.mutate({ tag, position })}
      >
        {(tag) => (
          <TagContextMenu tag={tag}>
            <div>
              <SidebarMenuButton
                asChild
                isActive={String(tag.id) === tagId}
                className="group-has-data-[sidebar=menu-badge]/menu-item:pr-9"
              >
                <Link to={`/tags/${tag.id}`} onClick={() => setOpenMobile(false)}>
                  <TagIcon className="text-muted-foreground" />
                  <span>{tag.name}</span>
                </Link>
              </SidebarMenuButton>
              {tag.activeTaskCount > 0 && (
                // The counts end where the icon of the group action does, whatever their number of digits.
                <SidebarMenuBadge className="right-2 justify-end text-muted-foreground">
                  {tag.activeTaskCount}
                </SidebarMenuBadge>
              )}
            </div>
          </TagContextMenu>
        )}
      </SortableSidebarMenu>
      <NewTagDialog open={isNewTagOpen} onOpenChange={setIsNewTagOpen} />
    </SidebarGroup>
  );
}
