import { IconTrash } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { ProjectDeleteDialog } from "@/components/project-delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import type { Project } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export function ProjectContextMenu({
  project,
  children,
}: {
  project: Project;
  children: ReactNode;
}) {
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
      <ProjectDeleteDialog
        project={project}
        open={isConfirmingDeletion}
        onOpenChange={setIsConfirmingDeletion}
      />
    </>
  );
}
