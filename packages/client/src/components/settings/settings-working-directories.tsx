import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import { IconFolder, IconPlus, IconTrash } from "@tabler/icons-react";
import { cn } from "cn";
import { type ReactNode, useState } from "react";
import { ProjectIcon } from "@/components/project-icon";
import { INTERACTIVE_ITEM_SENSORS, SortableProvider } from "@/components/sortable-provider";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { ItemFooter } from "@/components/ui/item";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { Project } from "@/lib/api";
import { useMachineRepositories } from "@/lib/machine-repositories";
import { useProjects } from "@/lib/projects";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import {
  abbreviateHomeDirectory,
  expandHomeDirectory,
  folderName,
  isAbsolutePath,
  isPath,
  useWorkingDirectoryName,
} from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

const WORKING_DIRECTORY_ROW_BOX_CLASS_NAME =
  "flex min-w-0 flex-1 items-center gap-2 rounded-md px-1.5 py-1.5 text-left text-sm outline-none";

const WORKING_DIRECTORY_ROW_HIGHLIGHT_CLASS_NAME =
  "hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted";

const PICKER_MESSAGE_CLASS_NAME = "px-3 py-6 text-center text-sm text-muted-foreground";

function withoutTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith("/") ? path.slice(0, -1) : path;
}

function WorkingDirectoryLabel({
  name,
  workingDirectory,
}: {
  name: string;
  workingDirectory: string;
}) {
  const homeDirectory = useMachineRepositories().data?.homeDirectory;
  return (
    <span className="grid min-w-0 flex-1">
      <span className="truncate font-medium">{name}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <IconFolder aria-hidden className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-mono">
          {homeDirectory === undefined
            ? workingDirectory
            : abbreviateHomeDirectory(workingDirectory, homeDirectory)}
        </span>
      </span>
    </span>
  );
}

function WorkingDirectoryPicker({
  selectedWorkingDirectory,
  otherWorkingDirectories,
  onSelect,
}: {
  selectedWorkingDirectory: string | null;
  otherWorkingDirectories: string[];
  onSelect: (workingDirectory: string) => void;
}) {
  const [query, setQuery] = useState("");
  const machineRepositories = useMachineRepositories();
  const trimmedQuery = query.trim();

  function renderTypedPath(): ReactNode {
    const homeDirectory = machineRepositories.data?.homeDirectory;
    const typedPath = withoutTrailingSlash(
      homeDirectory === undefined ? trimmedQuery : expandHomeDirectory(trimmedQuery, homeDirectory),
    );
    if (!isAbsolutePath(typedPath)) {
      return <p className={PICKER_MESSAGE_CLASS_NAME}>{m.working_directory_path_hint()}</p>;
    }
    if (otherWorkingDirectories.includes(typedPath)) {
      return <p className={PICKER_MESSAGE_CLASS_NAME}>{m.working_directory_already_added()}</p>;
    }
    return (
      <CommandGroup>
        <CommandItem
          value={typedPath}
          data-checked={typedPath === selectedWorkingDirectory}
          onSelect={() => onSelect(typedPath)}
        >
          <WorkingDirectoryLabel
            name={m.working_directory_use_path()}
            workingDirectory={typedPath}
          />
        </CommandItem>
      </CommandGroup>
    );
  }

  function renderRepositories(): ReactNode {
    if (machineRepositories.isError) {
      return (
        <p className={cn(PICKER_MESSAGE_CLASS_NAME, "text-destructive")}>
          {m.working_directory_repositories_load_failed()}
        </p>
      );
    }
    if (machineRepositories.data === undefined) {
      return null;
    }
    const lowerCaseQuery = trimmedQuery.toLowerCase();
    const matchingRepositories = machineRepositories.data.repositories.filter(
      (repository) =>
        !otherWorkingDirectories.includes(repository.path) &&
        (repository.name.toLowerCase().includes(lowerCaseQuery) ||
          folderName(repository.path).toLowerCase().includes(lowerCaseQuery)),
    );
    return (
      <>
        <CommandEmpty className={PICKER_MESSAGE_CLASS_NAME}>
          {m.working_directory_no_repository()}
        </CommandEmpty>
        {matchingRepositories.length > 0 && (
          <CommandGroup heading={m.working_directory_repositories()}>
            {matchingRepositories.map((repository) => (
              <CommandItem
                key={repository.path}
                value={repository.path}
                data-checked={repository.path === selectedWorkingDirectory}
                onSelect={() => onSelect(repository.path)}
              >
                <WorkingDirectoryLabel name={repository.name} workingDirectory={repository.path} />
              </CommandItem>
            ))}
          </CommandGroup>
        )}
      </>
    );
  }

  const queryIsPath = isPath(trimmedQuery);
  return (
    <Command shouldFilter={false}>
      <CommandInput
        value={query}
        onValueChange={setQuery}
        placeholder={m.working_directory_search_placeholder()}
        autoCapitalize="off"
        spellCheck={false}
        className="placeholder:text-muted-foreground"
      />
      <CommandList>{queryIsPath ? renderTypedPath() : renderRepositories()}</CommandList>
      {!queryIsPath && (
        <p className="-mx-1 border-t px-3 pt-2 pb-1 text-xs text-muted-foreground">
          {m.working_directory_path_hint()}
        </p>
      )}
    </Command>
  );
}

function WorkingDirectoryPopover({
  selectedWorkingDirectory,
  otherWorkingDirectories,
  onSelect,
  onRemove,
  children,
}: {
  selectedWorkingDirectory: string | null;
  otherWorkingDirectories: string[];
  onSelect: (workingDirectory: string) => void;
  onRemove?: () => void;
  children: ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-72 gap-0 p-0"
      >
        <WorkingDirectoryPicker
          selectedWorkingDirectory={selectedWorkingDirectory}
          otherWorkingDirectories={otherWorkingDirectories}
          onSelect={(workingDirectory) => {
            setIsOpen(false);
            if (workingDirectory !== selectedWorkingDirectory) {
              onSelect(workingDirectory);
            }
          }}
        />
        {onRemove !== undefined && (
          // Outside the command, whose Enter key selects its highlighted entry.
          <div className="border-t p-1">
            <button
              type="button"
              className="flex w-full items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm text-destructive outline-hidden hover:bg-destructive/10 focus-visible:bg-destructive/10"
              onClick={onRemove}
            >
              <IconTrash aria-hidden className="size-4 shrink-0" />
              {m.working_directory_remove()}
            </button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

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
          <WorkingDirectoryLabel name={name} workingDirectory={workingDirectory} />
        </button>
      </WorkingDirectoryPopover>
    </div>
  );
}

function ProjectWorkingDirectories({
  project,
  workingDirectories,
  onChange,
}: {
  project: Pick<Project, "id" | "name" | "color">;
  workingDirectories: string[];
  onChange: (newWorkingDirectories: string[]) => void;
}) {
  const projectNameId = `working-directories-project-${project.id}`;

  function withoutWorkingDirectory(removedWorkingDirectory: string): string[] {
    return workingDirectories.filter(
      (workingDirectory) => workingDirectory !== removedWorkingDirectory,
    );
  }

  return (
    <div role="group" aria-labelledby={projectNameId} className="-mx-1.5 grid min-w-0">
      <div className="flex min-w-0 items-center gap-2 px-1.5 py-1 [&>svg]:size-4 [&>svg]:shrink-0">
        <ProjectIcon project={project} />
        <span id={projectNameId} className="min-w-0 truncate font-medium">
          {project.name}
        </span>
      </div>
      {workingDirectories.length > 0 && (
        <SortableProvider
          items={workingDirectories.map((workingDirectory) => ({ id: workingDirectory }))}
          sensors={INTERACTIVE_ITEM_SENSORS}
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
          <div role="list" aria-labelledby={projectNameId} className="grid min-w-0">
            {workingDirectories.map((workingDirectory, index) => (
              <WorkingDirectoryItem
                key={workingDirectory}
                workingDirectory={workingDirectory}
                index={index}
                otherWorkingDirectories={withoutWorkingDirectory(workingDirectory)}
                onChange={(newWorkingDirectory) =>
                  onChange(
                    workingDirectories.map((candidate) =>
                      candidate === workingDirectory ? newWorkingDirectory : candidate,
                    ),
                  )
                }
                onRemove={() => onChange(withoutWorkingDirectory(workingDirectory))}
              />
            ))}
          </div>
        </SortableProvider>
      )}
      <div className="flex min-w-0">
        <WorkingDirectoryPopover
          selectedWorkingDirectory={null}
          otherWorkingDirectories={workingDirectories}
          onSelect={(newWorkingDirectory) => onChange([...workingDirectories, newWorkingDirectory])}
        >
          <button
            type="button"
            className={cn(
              WORKING_DIRECTORY_ROW_BOX_CLASS_NAME,
              WORKING_DIRECTORY_ROW_HIGHLIGHT_CLASS_NAME,
              "text-muted-foreground/70 hover:text-foreground data-[state=open]:text-foreground",
            )}
          >
            <IconPlus aria-hidden className="size-4" />
            {m.working_directory_add()}
          </button>
        </WorkingDirectoryPopover>
      </div>
    </div>
  );
}

export function WorkingDirectoriesOption() {
  const workingDirectoriesByProjectId = useSettings()?.workingDirectoriesByProjectId;
  const projects = useProjects();
  const updateSettings = useUpdateSettings();
  if (workingDirectoriesByProjectId === undefined) {
    return null;
  }

  return (
    <ItemFooter className="flex-wrap border-t pt-3.5">
      <div className="flex min-w-0 basis-full flex-col gap-0.5">
        <span>{m.working_directories()}</span>
        <span className="text-muted-foreground">{m.working_directories_description()}</span>
      </div>
      <div className="grid min-w-0 basis-full gap-3">
        {projects.map((project) => (
          <ProjectWorkingDirectories
            key={project.id}
            project={project}
            workingDirectories={workingDirectoriesByProjectId[project.id] ?? []}
            onChange={(newWorkingDirectories) =>
              updateSettings.mutate({
                workingDirectoriesByProjectId: {
                  ...workingDirectoriesByProjectId,
                  [project.id]: newWorkingDirectories,
                },
              })
            }
          />
        ))}
      </div>
    </ItemFooter>
  );
}
