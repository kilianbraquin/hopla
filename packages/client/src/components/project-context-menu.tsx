import { IconTrash } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { ProjectDeleteDialog } from "@/components/project-delete-dialog";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { WorkingDirectoryContextMenuItems } from "@/components/working-directory-actions";
import type { Project } from "@/lib/api";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { useProjectWorkingDirectories } from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

export function ProjectContextMenu({
  project,
  children,
}: {
  project: Project;
  children: ReactNode;
}) {
  const [isConfirmingDeletion, setIsConfirmingDeletion] = useState(false);
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  const workingDirectories = useProjectWorkingDirectories(project.id);
  const canOpenNewSession = isClaudeCodeEnabled && workingDirectories.length > 0;
  return (
    <>
      <ContextMenu>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent>
          {canOpenNewSession && (
            <>
              <WorkingDirectoryContextMenuItems workingDirectories={workingDirectories} />
              <ContextMenuSeparator />
            </>
          )}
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
