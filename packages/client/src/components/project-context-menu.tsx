import { IconTrash } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { ProjectDeleteDialog } from "@/components/project-delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import type { Project } from "@/lib/api";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { m } from "@/paraglide/messages.js";

export function ProjectContextMenu({
  project,
  children,
}: {
  project: Project;
  children: ReactNode;
}) {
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
      <ProjectDeleteDialog
        project={project}
        open={deletion.isOpen}
        onOpenChange={deletion.setIsOpen}
      />
    </>
  );
}
