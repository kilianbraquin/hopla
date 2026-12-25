import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import { IconFolder, IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { WorkingDirectoryPopover } from "@/components/settings/settings-working-directory-picker";
import { INTERACTIVE_ITEM_SENSORS, SortableProvider } from "@/components/sortable-provider";
import type { Project } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { useAbbreviatedPath, useWorkingDirectoryName } from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

const WORKING_DIRECTORY_ROW_BOX_CLASS_NAME =
  "flex min-w-0 flex-1 items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none";

const WORKING_DIRECTORY_ROW_HIGHLIGHT_CLASS_NAME =
  "hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted";

function WorkingDirectoryItem({
  workingDirectory,
  index,
  otherWorkingDirectories,
  onChange,
  onRemove,
}: {
  workingDirectory: string;
  index: number;
  otherWorkingDirectories: string[];
  onChange: (newWorkingDirectory: string) => void;
  onRemove: () => void;
}) {
  const { ref, isDragSource } = useSortable({
    id: workingDirectory,
    index,
    modifiers: [RestrictToVerticalAxis],
  });
  const name = useWorkingDirectoryName(workingDirectory);
  const path = useAbbreviatedPath(workingDirectory);
  return (
    <div
      ref={ref}
      role="listitem"
      data-dragged={isDragSource || undefined}
      // dnd-kit unsets the background of the item it drags, in a layer that wins over ours.
      className="flex min-w-0 rounded-md ring-ring outline-hidden focus-visible:ring-2 data-dragged:bg-accent!"
    >
      <WorkingDirectoryPopover
        selectedWorkingDirectory={workingDirectory}
        otherWorkingDirectories={otherWorkingDirectories}
        onSelect={onChange}
        onRemove={onRemove}
      >
        <button
          type="button"
          className={cn(
            WORKING_DIRECTORY_ROW_BOX_CLASS_NAME,
            WORKING_DIRECTORY_ROW_HIGHLIGHT_CLASS_NAME,
          )}
          title={workingDirectory}
        >
          <IconFolder aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="flex min-w-0 flex-1 items-baseline gap-2 overflow-hidden">
            <span className="max-w-full shrink-0 truncate font-medium">{name}</span>
            <span className="min-w-0 truncate font-mono text-xs text-muted-foreground">{path}</span>
          </span>
        </button>
      </WorkingDirectoryPopover>
    </div>
  );
}

export function ProjectWorkingDirectories({ projectId }: { projectId: Project["id"] }) {
  const workingDirectoriesByProjectId = useSettings()?.workingDirectoriesByProjectId;
  const updateSettings = useUpdateSettings();

  if (workingDirectoriesByProjectId === undefined) {
    return null;
  }
  const workingDirectories = workingDirectoriesByProjectId[projectId] ?? [];

  function saveWorkingDirectories(newWorkingDirectories: string[]) {
    updateSettings.mutate({
      workingDirectoriesByProjectId: {
        ...workingDirectoriesByProjectId,
        [projectId]: newWorkingDirectories,
      },
    });
  }

  function withoutWorkingDirectory(removedWorkingDirectory: string): string[] {
    return workingDirectories.filter(
      (workingDirectory) => workingDirectory !== removedWorkingDirectory,
    );
  }

  return (
    <SettingsSection
      title={m.working_directories()}
      description={m.working_directories_description()}
    >
      <SettingsSurface>
        <div className="grid p-2">
          {workingDirectories.length > 0 && (
            <SortableProvider
              items={workingDirectories.map((workingDirectory) => ({ id: workingDirectory }))}
              sensors={INTERACTIVE_ITEM_SENSORS}
              onMove={({ id: movedWorkingDirectory }, position) =>
                saveWorkingDirectories(
                  withoutWorkingDirectory(movedWorkingDirectory).toSpliced(
                    position,
                    0,
                    movedWorkingDirectory,
                  ),
                )
              }
            >
              <div role="list" aria-label={m.working_directories()} className="grid min-w-0">
                {workingDirectories.map((workingDirectory, index) => (
                  <WorkingDirectoryItem
                    key={workingDirectory}
                    workingDirectory={workingDirectory}
                    index={index}
                    otherWorkingDirectories={withoutWorkingDirectory(workingDirectory)}
                    onChange={(newWorkingDirectory) =>
                      saveWorkingDirectories(
                        workingDirectories.map((candidate) =>
                          candidate === workingDirectory ? newWorkingDirectory : candidate,
                        ),
                      )
                    }
                    onRemove={() =>
                      saveWorkingDirectories(withoutWorkingDirectory(workingDirectory))
                    }
                  />
                ))}
              </div>
            </SortableProvider>
          )}
          <div className="flex min-w-0">
            <WorkingDirectoryPopover
              selectedWorkingDirectory={null}
              otherWorkingDirectories={workingDirectories}
              onSelect={(newWorkingDirectory) =>
                saveWorkingDirectories([...workingDirectories, newWorkingDirectory])
              }
            >
              <button
                type="button"
                className={cn(
                  WORKING_DIRECTORY_ROW_BOX_CLASS_NAME,
                  WORKING_DIRECTORY_ROW_HIGHLIGHT_CLASS_NAME,
                  "text-muted-foreground/70 hover:text-foreground data-[state=open]:text-foreground",
                )}
              >
                <IconPlus aria-hidden className="size-4 shrink-0" />
                {m.working_directory_add()}
              </button>
            </WorkingDirectoryPopover>
          </div>
        </div>
      </SettingsSurface>
    </SettingsSection>
  );
}
