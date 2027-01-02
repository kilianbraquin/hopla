import { IconChevronDown, IconFolder, IconPencil } from "@tabler/icons-react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { ButtonGroup, ButtonGroupSeparator } from "@/components/ui/button-group";
import {
  ContextMenuItem,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
} from "@/components/ui/context-menu";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { WorkingDirectoriesDialog } from "@/components/working-directories-dialog";
import ClaudeIcon from "@/icons/brands/claude.svg?react";
import type { Project } from "@/lib/api";
import { CLAUDE_ORANGE } from "@/lib/brand-colors";
import { useForegroundDialog } from "@/lib/foreground-dialog";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { useProjectWorkingDirectories, useWorkingDirectoryName } from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

function newSessionUrl(workingDirectory: string, prompt: string | undefined): string {
  const url = `claude://code/new?folder=${encodeURIComponent(workingDirectory)}`;
  return prompt === undefined ? url : `${url}&q=${encodeURIComponent(prompt)}`;
}

function WorkingDirectoryName({ workingDirectory }: { workingDirectory: string }) {
  return useWorkingDirectoryName(workingDirectory);
}

function NewSessionIconAndLabel() {
  return (
    <>
      <ClaudeIcon className={CLAUDE_ORANGE} aria-hidden />
      <span className="@max-xl:sr-only">{m.app_claude_new_session()}</span>
    </>
  );
}

export function WorkingDirectoryActions({
  project,
  claudePrompt,
}: {
  project: Pick<Project, "id" | "name" | "color">;
  claudePrompt: string | undefined;
}) {
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  const workingDirectories = useProjectWorkingDirectories(project.id);
  const workingDirectoriesDialog = useForegroundDialog();
  if (!isClaudeCodeEnabled) {
    return null;
  }

  const [defaultWorkingDirectory] = workingDirectories;
  return (
    <ButtonGroup className="rounded-md bg-input/30 ring-1 ring-border ring-inset">
      <DropdownMenu>
        {defaultWorkingDirectory === undefined ? (
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-1.5">
              <NewSessionIconAndLabel />
            </Button>
          </DropdownMenuTrigger>
        ) : (
          <>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="sm" className="gap-1.5 @max-xl:hidden" asChild>
                  <a href={newSessionUrl(defaultWorkingDirectory, claudePrompt)}>
                    <NewSessionIconAndLabel />
                  </a>
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <WorkingDirectoryName workingDirectory={defaultWorkingDirectory} />
              </TooltipContent>
            </Tooltip>
            <ButtonGroupSeparator className="data-vertical:my-2 @max-xl:hidden" />
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" className="@max-xl:rounded-l-md!">
                <ClaudeIcon className={cn(CLAUDE_ORANGE, "@xl:hidden")} aria-hidden />
                <span className="sr-only @xl:hidden">{m.app_claude_new_session()}</span>
                <IconChevronDown className="@max-xl:hidden" aria-hidden />
                <span className="sr-only @max-xl:hidden">{m.working_directory_choose()}</span>
              </Button>
            </DropdownMenuTrigger>
          </>
        )}
        <DropdownMenuContent align="end" className="w-auto">
          <DropdownMenuLabel>{m.app_claude_new_session()}</DropdownMenuLabel>
          {workingDirectories.length === 0 && (
            <p className="px-2 py-1.5 text-sm text-muted-foreground">
              {m.working_directories_none()}
            </p>
          )}
          {workingDirectories.map((workingDirectory) => (
            <DropdownMenuItem key={workingDirectory} asChild>
              <a href={newSessionUrl(workingDirectory, claudePrompt)}>
                <IconFolder aria-hidden />
                <WorkingDirectoryName workingDirectory={workingDirectory} />
              </a>
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => workingDirectoriesDialog.setIsOpen(true)}>
            <IconPencil aria-hidden />
            {m.working_directories_edit()}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <WorkingDirectoriesDialog
        project={project}
        open={workingDirectoriesDialog.isOpen}
        onOpenChange={workingDirectoriesDialog.setIsOpen}
      />
    </ButtonGroup>
  );
}

export function WorkingDirectoryContextMenuItems({
  workingDirectories,
  claudePrompt,
}: {
  workingDirectories: string[];
  claudePrompt: string | undefined;
}) {
  const [defaultWorkingDirectory, ...otherWorkingDirectories] = workingDirectories;
  if (defaultWorkingDirectory === undefined) {
    return null;
  }
  const label = (
    <>
      <ClaudeIcon className={CLAUDE_ORANGE} aria-hidden />
      {m.app_claude_new_session()}
    </>
  );
  if (otherWorkingDirectories.length === 0) {
    return (
      <ContextMenuItem asChild>
        <a href={newSessionUrl(defaultWorkingDirectory, claudePrompt)}>{label}</a>
      </ContextMenuItem>
    );
  }
  return (
    <ContextMenuSub>
      <ContextMenuSubTrigger className="gap-2.5">{label}</ContextMenuSubTrigger>
      <ContextMenuSubContent>
        {workingDirectories.map((workingDirectory) => (
          <ContextMenuItem key={workingDirectory} asChild>
            <a href={newSessionUrl(workingDirectory, claudePrompt)}>
              <IconFolder aria-hidden />
              <WorkingDirectoryName workingDirectory={workingDirectory} />
            </a>
          </ContextMenuItem>
        ))}
      </ContextMenuSubContent>
    </ContextMenuSub>
  );
}
