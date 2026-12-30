import { IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { TagDeleteDialog } from "@/components/tag-delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import type { Tag } from "@/lib/api";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { m } from "@/paraglide/messages.js";

export function TagContextMenu({ tag, children }: { tag: Tag; children: ReactNode }) {
  const deletion = useForegroundDialog();

  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          <ContextMenuItem variant="destructive" onSelect={() => deletion.setIsOpen(true)}>
            <IconTrash aria-hidden />
            {m.action_delete()}
          </ContextMenuItem>
        </ContextMenuContent>
      </ContextMenu>
      <TagDeleteDialog tag={tag} open={deletion.isOpen} onOpenChange={deletion.setIsOpen} />
    </>
  );
}
