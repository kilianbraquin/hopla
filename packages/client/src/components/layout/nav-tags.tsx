import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useParams } from "react-router";
import { toast } from "sonner";
import { NavCountedEntry } from "@/components/layout/nav-counted-entry";
import { NavGroupHeader } from "@/components/layout/nav-group-header";
import { SortableSidebarMenu } from "@/components/layout/sortable-sidebar-menu";
import { NewTagDialog } from "@/components/new-tag-dialog";
import { TagContextMenu } from "@/components/tag-context-menu";
import { TagIcon } from "@/components/tag-icon";
import { SidebarGroup } from "@/components/ui/sidebar";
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
  const { data: tags = [] } = useQuery(tagsQueryOptions);
  const [isNewTagOpen, setIsNewTagOpen] = useState(false);
  const moveTag = useMoveTag();

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <NavGroupHeader
        label={m.label_tags()}
        createLabel={m.tag_create()}
        onCreate={() => setIsNewTagOpen(true)}
      />
      <SortableSidebarMenu
        items={tags}
        onMove={(tag, position) => moveTag.mutate({ tag, position })}
      >
        {(tag) => (
          <TagContextMenu tag={tag}>
            <div>
              <NavCountedEntry
                url={`/tags/${tag.id}`}
                name={tag.name}
                icon={<TagIcon className="text-muted-foreground" />}
                activeTaskCount={tag.activeTaskCount}
                isActive={String(tag.id) === tagId}
              />
            </div>
          </TagContextMenu>
        )}
      </SortableSidebarMenu>
      <NewTagDialog open={isNewTagOpen} onOpenChange={setIsNewTagOpen} />
    </SidebarGroup>
  );
}
