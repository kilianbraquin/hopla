import { IconChevronDown, IconFolder, IconPencil } from "@tabler/icons-react";
import { cn } from "cn";
import { Fragment, type ComponentType, type SVGProps } from "react";
import { Link } from "react-router";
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
import ClaudeIcon from "@/icons/brands/claude.svg?react";
import { CLAUDE_ORANGE } from "@/lib/brand-colors";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { projectSettingsUrl } from "@/lib/settings-page";
import { useProjectWorkingDirectories, useWorkingDirectoryName } from "@/lib/working-directories";
import { m } from "@/paraglide/messages.js";

function claudeUrl(workingDirectory: string, prompt: string | undefined): string {
  const newSessionUrl = `claude://code/new?folder=${encodeURIComponent(workingDirectory)}`;
  return prompt === undefined ? newSessionUrl : `${newSessionUrl}&q=${encodeURIComponent(prompt)}`;
}

type WorkingDirectoryApp = {
  label: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  iconClassName?: string;
  url: (workingDirectory: string) => string;
};

function WorkingDirectoryName({ workingDirectory }: { workingDirectory: string }) {
  return useWorkingDirectoryName(workingDirectory);
}

function AppIconAndLabel({ app }: { app: WorkingDirectoryApp }) {
  return (
    <>
      <app.icon className={app.iconClassName} aria-hidden />
      <span className="@max-xl:sr-only">{app.label}</span>
    </>
  );
}

function AppMenu({
  app,
  projectId,
  workingDirectories,
}: {
  app: WorkingDirectoryApp;
  projectId: number;
  workingDirectories: string[];
}) {
  const [mainWorkingDirectory] = workingDirectories;
  return (
    <DropdownMenu>
      {mainWorkingDirectory === undefined ? (
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-1.5">
            <AppIconAndLabel app={app} />
          </Button>
        </DropdownMenuTrigger>
      ) : (
        <>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="sm" className="gap-1.5 @max-xl:hidden" asChild>
                <a href={app.url(mainWorkingDirectory)}>
                  <AppIconAndLabel app={app} />
                </a>
              </Button>
            </TooltipTrigger>
            <TooltipContent>
              <WorkingDirectoryName workingDirectory={mainWorkingDirectory} />
            </TooltipContent>
          </Tooltip>
          <ButtonGroupSeparator className="data-vertical:my-2 @max-xl:hidden" />
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" className="@max-xl:rounded-l-md!">
              <app.icon className={cn(app.iconClassName, "@xl:hidden")} aria-hidden />
              <span className="sr-only @xl:hidden">{app.label}</span>
              <IconChevronDown className="@max-xl:hidden" aria-hidden />
              <span className="sr-only @max-xl:hidden">{m.working_directory_choose()}</span>
            </Button>
          </DropdownMenuTrigger>
        </>
      )}
      <DropdownMenuContent align="end" className="w-auto">
        <DropdownMenuLabel>{app.label}</DropdownMenuLabel>
        {workingDirectories.length === 0 && (
          <p className="px-2 py-1.5 text-sm text-muted-foreground">
            {m.working_directories_none()}
          </p>
        )}
        {workingDirectories.map((workingDirectory) => (
          <DropdownMenuItem key={workingDirectory} asChild>
            <a href={app.url(workingDirectory)}>
              <IconFolder aria-hidden />
              <WorkingDirectoryName workingDirectory={workingDirectory} />
            </a>
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to={projectSettingsUrl(projectId)}>
            <IconPencil aria-hidden />
            {m.working_directories_edit()}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function AppContextMenuItem({
  app,
  workingDirectories,
}: {
  app: WorkingDirectoryApp;
  workingDirectories: string[];
}) {
  const [mainWorkingDirectory, ...otherWorkingDirectories] = workingDirectories;
  if (mainWorkingDirectory === undefined) {
    return null;
  }
  const label = (
    <>
      <app.icon className={app.iconClassName} aria-hidden />
      {app.label}
    </>
  );
  if (otherWorkingDirectories.length === 0) {
    return (
      <ContextMenuItem asChild>
        <a href={app.url(mainWorkingDirectory)}>{label}</a>
      </ContextMenuItem>
    );
  }
  return (
    <ContextMenuSub>
      <ContextMenuSubTrigger className="gap-2.5">{label}</ContextMenuSubTrigger>
      <ContextMenuSubContent>
        {workingDirectories.map((workingDirectory) => (
          <ContextMenuItem key={workingDirectory} asChild>
            <a href={app.url(workingDirectory)}>
              <IconFolder aria-hidden />
              <WorkingDirectoryName workingDirectory={workingDirectory} />
            </a>
          </ContextMenuItem>
        ))}
      </ContextMenuSubContent>
    </ContextMenuSub>
  );
}

function getWorkingDirectoryApps(claudePrompt: string | undefined): WorkingDirectoryApp[] {
  return [
    {
      label: m.app_claude_new_session(),
      icon: ClaudeIcon,
      iconClassName: CLAUDE_ORANGE,
      url: (workingDirectory) => claudeUrl(workingDirectory, claudePrompt),
    },
  ];
}

export function WorkingDirectoryActions({
  projectId,
  claudePrompt,
}: {
  projectId: number;
  claudePrompt: string | undefined;
}) {
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  const workingDirectories = useProjectWorkingDirectories(projectId);
  if (!isClaudeCodeEnabled) {
    return null;
  }

  const apps = getWorkingDirectoryApps(claudePrompt);

  return (
    <ButtonGroup className="rounded-md bg-input/30 ring-1 ring-border ring-inset">
      {apps.map((app, appIndex) => (
        <Fragment key={app.label}>
          {appIndex > 0 && <ButtonGroupSeparator className="data-vertical:my-2" />}
          <AppMenu app={app} projectId={projectId} workingDirectories={workingDirectories} />
        </Fragment>
      ))}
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
  return getWorkingDirectoryApps(claudePrompt).map((app) => (
    <AppContextMenuItem key={app.label} app={app} workingDirectories={workingDirectories} />
  ));
}
