import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import { IconFolder, IconGripVertical, IconPlus, IconX } from "@tabler/icons-react";
import { cn } from "cn";
import {
  DialogContentWithCloseButton,
  DialogHeaderBesideCloseButton,
} from "@/components/dialog-with-close-button";
import { ProjectIcon } from "@/components/project-icon";
import { SortableProvider } from "@/components/sortable-provider";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { WorkingDirectoryPopover } from "@/components/working-directory-picker";
import type { Project } from "@/lib/api";
import { focusOpenedDialog } from "@/lib/dialog-focus";
import { useUpdateSettings } from "@/lib/settings";
import {
  useAbbreviatedPath,
  useProjectWorkingDirectories,
  useWorkingDirectoryName,
} from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

const ROW_CLASS_NAME = "flex min-w-0 items-center gap-2 rounded-md py-0.5 pr-0.5 pl-2";

function WorkingDirectoryRowContent({
  workingDirectory,
  isDefault = false,
  onRemove,
}: {
  workingDirectory: string;
  isDefault?: boolean;
  onRemove: () => void;
}) {
  const name = useWorkingDirectoryName(workingDirectory);
  const path = useAbbreviatedPath(workingDirectory);
  return (
    <>
      <span
        className="flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden"
        title={workingDirectory}
      >
        <span className="min-w-0 truncate font-medium">{name}</span>
        {isDefault && (
          <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 text-xs">
            {m.working_directory_default()}
          </span>
        )}
        {/* The path gives up its whole width before the name loses any. */}
        <span className="min-w-0 shrink-9999 truncate font-mono text-xs text-muted-foreground">
          {path}
        </span>
      </span>
      <Button
        variant="ghost"
        size="icon-sm"
        className="text-muted-foreground"
        aria-label={m.working_directory_remove({ name })}
        onClick={onRemove}
      >
        <IconX aria-hidden />
      </Button>
    </>
  );
}

function SortableWorkingDirectoryRow({
  workingDirectory,
  index,
  onRemove,
}: {
  workingDirectory: string;
  index: number;
  onRemove: () => void;
}) {
  const { ref, handleRef, isDragSource } = useSortable({
    id: workingDirectory,
    index,
    modifiers: [RestrictToVerticalAxis],
  });
  const name = useWorkingDirectoryName(workingDirectory);
  return (
    <div
      ref={ref}
      role="listitem"
      data-dragged={isDragSource || undefined}
      // dnd-kit unsets the background of the item it drags, in a layer that wins over ours.
      className={cn(ROW_CLASS_NAME, "data-dragged:bg-accent!")}
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={m.working_directory_move({ name })}
        aria-roledescription={m.sortable_button_role()}
        className="shrink-0 cursor-grab rounded-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <IconGripVertical aria-hidden className="size-4" />
      </button>
      <WorkingDirectoryRowContent
        workingDirectory={workingDirectory}
        isDefault={index === 0}
        onRemove={onRemove}
      />
    </div>
  );
}

function WorkingDirectoryList({
  workingDirectories,
  onChange,
}: {
  workingDirectories: string[];
  onChange: (newWorkingDirectories: string[]) => void;
}) {
  function withoutWorkingDirectory(removedWorkingDirectory: string): string[] {
    return workingDirectories.filter(
      (workingDirectory) => workingDirectory !== removedWorkingDirectory,
    );
  }

  return (
    <SortableProvider
      items={workingDirectories.map((workingDirectory) => ({ id: workingDirectory }))}
      onMove={({ id: movedWorkingDirectory }, position) =>
        onChange(
          withoutWorkingDirectory(movedWorkingDirectory).toSpliced(
            position,
            0,
            movedWorkingDirectory,
          ),
        )
      }
    >
      <div role="list" aria-label={m.working_directories()} className="grid min-w-0">
        {workingDirectories.map((workingDirectory, index) => {
          const removeWorkingDirectory = () => onChange(withoutWorkingDirectory(workingDirectory));
          return workingDirectories.length > 1 ? (
            <SortableWorkingDirectoryRow
              key={workingDirectory}
              workingDirectory={workingDirectory}
              index={index}
              onRemove={removeWorkingDirectory}
            />
          ) : (
            <div key={workingDirectory} role="listitem" className={ROW_CLASS_NAME}>
              <IconFolder aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <WorkingDirectoryRowContent
                workingDirectory={workingDirectory}
                onRemove={removeWorkingDirectory}
              />
            </div>
          );
        })}
      </div>
    </SortableProvider>
  );
}

function ProjectWorkingDirectories({ projectId }: { projectId: Project["id"] }) {
  const workingDirectories = useProjectWorkingDirectories(projectId);
  const updateSettings = useUpdateSettings();

  function saveWorkingDirectories(newWorkingDirectories: string[]) {
    updateSettings.mutate({
      workingDirectoriesByProjectId: { [projectId]: newWorkingDirectories },
    });
  }

  return (
    <div className="grid min-w-0 rounded-lg bg-background/60 p-2">
      {workingDirectories.length > 0 && (
        <WorkingDirectoryList
          workingDirectories={workingDirectories}
          onChange={saveWorkingDirectories}
        />
      )}
      <WorkingDirectoryPopover
        addedWorkingDirectories={workingDirectories}
        onSelect={(newWorkingDirectory) =>
          saveWorkingDirectories([...workingDirectories, newWorkingDirectory])
        }
      >
        <button
          type="button"
          className="flex min-w-0 items-center gap-2 rounded-md px-2 py-1.5 text-left text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted data-[state=open]:text-foreground"
        >
          <IconPlus aria-hidden className="size-4 shrink-0" />
          {m.working_directory_add()}
        </button>
      </WorkingDirectoryPopover>
    </div>
  );
}

export function WorkingDirectoriesDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Pick<Project, "id" | "name" | "color">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContentWithCloseButton onOpenAutoFocus={focusOpenedDialog}>
        <DialogHeaderBesideCloseButton
          title={
            <span className="[&>svg]:mr-1 [&>svg]:inline-block [&>svg]:size-4 [&>svg]:align-[-0.15em]">
              {m.working_directories_of()} <ProjectIcon project={project} />
              {project.name}
            </span>
          }
          explanation={m.working_directories_description()}
        />
        <ProjectWorkingDirectories projectId={project.id} />
      </DialogContentWithCloseButton>
    </Dialog>
  );
}
