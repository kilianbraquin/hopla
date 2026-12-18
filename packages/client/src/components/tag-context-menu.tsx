import { IconTrash } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { TagDeleteDialog } from "@/components/tag-delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import type { Tag } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function TagContextMenu({ tag, children }: { tag: Tag; children: ReactNode }) {
  const [isConfirmingDeletion, setIsConfirmingDeletion] = useState(false);
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem variant="destructive" onSelect={() => setIsConfirmingDeletion(true)}>
            <IconTrash aria-hidden />
            {m.action_delete()}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <TagDeleteDialog
        tag={tag}
        open={isConfirmingDeletion}
        onOpenChange={setIsConfirmingDeletion}
      />
    </>
  );
}
