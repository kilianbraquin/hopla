import { IconFolder, IconTrash } from "@tabler/icons-react";
import { cn } from "cn";
import { type ReactNode, useState } from "react";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useMachineRepositories } from "@/lib/machine-repositories";
import {
  expandHomeDirectory,
  folderName,
  isAbsolutePath,
  isPath,
  useAbbreviatedPath,
} from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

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
  const path = useAbbreviatedPath(workingDirectory);
  return (
    <span className="grid min-w-0 flex-1">
      <span className="truncate font-medium">{name}</span>
      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground">
        <IconFolder aria-hidden className="size-3.5 shrink-0" />
        <span className="min-w-0 flex-1 truncate font-mono">{path}</span>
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

export function WorkingDirectoryPopover({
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
