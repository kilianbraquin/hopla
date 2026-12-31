import { IconChevronDown, IconExternalLink } from "@tabler/icons-react";
import { type HotkeyChord, useHotkey } from "@tanstack/react-hotkeys";
import { cn } from "cn";
import { Toolbar } from "radix-ui";
import { type RefObject, useEffect, useId, useRef } from "react";
import { IgnoreTaskSuggestionButton } from "@/components/inbox/inbox-ignore-task-suggestion-button";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Project, TaskSuggestion } from "@/lib/api";
import { isNothingFocused } from "@/lib/dialog-focus";
import { useCreateSuggestedTask, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { useProjects } from "@/lib/projects";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

// A row whose change waits for the backend takes no other one.
export const PENDING_ROW_CLASS_NAME = "pointer-events-none opacity-50";

const MAXIMUM_PROJECT_BUTTON_COUNT = 6;
const IGNORE_HOTKEY: HotkeyChord = "Mod+Backspace";

const PROJECT_BUTTON_CLASS_NAME =
  "min-w-0 justify-start pointer-coarse:h-10 pointer-coarse:px-3 pointer-coarse:text-sm @md:max-w-44 [&_svg]:size-3.5! pointer-coarse:[&_svg]:size-4!";

function useProjectChoices() {
  const projects = useProjects();
  const hasMenu = projects.length > MAXIMUM_PROJECT_BUTTON_COUNT;
  const buttonCount = hasMenu ? MAXIMUM_PROJECT_BUTTON_COUNT - 1 : projects.length;
  return {
    buttonProjects: [null, ...projects.slice(0, buttonCount)],
    menuProjects: projects.slice(buttonCount),
  };
}

function OtherProjectsMenu({
  projects,
  onProjectChoose,
}: {
  projects: Project[];
  onProjectChoose: (projectId: number) => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Toolbar.Button asChild>
          <Button variant="outline" size="xs" className={PROJECT_BUTTON_CLASS_NAME}>
            {m.inbox_create_in_other_project()}
            <IconChevronDown aria-hidden className="text-muted-foreground" />
          </Button>
        </Toolbar.Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-auto max-w-72">
        {projects.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => onProjectChoose(project.id)}>
            <TaskProjectLabel project={project} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function UnfoldedTaskSuggestion({
  integrationId,
  suggestion,
  linkRef,
}: {
  integrationId: SynchronizedIntegrationId;
  suggestion: TaskSuggestion;
  linkRef: RefObject<HTMLAnchorElement | null>;
}) {
  const create = useCreateSuggestedTask(integrationId, suggestion);
  const ignore = useIgnoreTaskSuggestions();
  const [readLink] = useReadLinksOfEnabledIntegrations([suggestion.url]);
  const { buttonProjects, menuProjects } = useProjectChoices();
  const rowRef = useRef<HTMLDivElement>(null);
  const projectsLabelId = useId();
  const isPending = create.isPending || ignore.isPending;
  const lastWordIndex = suggestion.title.lastIndexOf(" ") + 1;

  // The whole row comes in sight, as its projects are what it is unfolded for. When something has the
  // focus, the list changed by itself, and scrolling could hide it. This effect runs before the one of
  // the list, which then gives the focus to this row.
  useEffect(() => {
    if (isNothingFocused()) {
      rowRef.current?.scrollIntoView({ block: "nearest" });
    }
  }, []);

  function createInProject(projectId?: number) {
    if (!isPending) {
      create.mutate(projectId);
    }
  }

  function ignoreSuggestion() {
    if (!isPending) {
      ignore.mutate([suggestion.url]);
    }
  }

  useHotkey(
    IGNORE_HOTKEY,
    (event) => {
      // Held down, the keys would ignore the suggestions that unfold one after the other.
      if (!event.repeat) {
        ignoreSuggestion();
      }
    },
    { target: rowRef },
  );

  return (
    <div
      ref={rowRef}
      role="listitem"
      aria-busy={isPending}
      className={cn(
        // The margins bring the title of a section in sight with its first row, and the projects above
        // a toast.
        "-mx-2 my-1 flex scroll-mt-14 scroll-mb-24 flex-col gap-2.5 rounded-lg bg-muted/50 py-2 pr-1 pl-2 text-sm ring-1 ring-border",
        isPending && PENDING_ROW_CLASS_NAME,
      )}
    >
      <div className="flex items-start gap-2">
        <a
          ref={linkRef}
          href={suggestion.url}
          target="_blank"
          rel="noreferrer"
          className="group/link flex min-w-0 flex-1 flex-col gap-0.5 rounded-md outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <span className="leading-5 font-medium wrap-break-word">
            {suggestion.title.slice(0, lastWordIndex)}
            {/* The icon goes to the next line with the last word, never alone. */}
            <span className="inline-block max-w-full">
              {suggestion.title.slice(lastWordIndex)}
              <IconExternalLink
                aria-hidden
                className="ml-1.5 inline size-3.5 align-[-2px] text-muted-foreground group-hover/link:text-foreground"
              />
            </span>
          </span>
          {readLink?.renderTaskSuggestionDetails()}
        </a>
        <IgnoreTaskSuggestionButton hotkey={IGNORE_HOTKEY} onClick={ignoreSuggestion} />
      </div>
      <Toolbar.Root
        aria-labelledby={projectsLabelId}
        className="grid grid-cols-2 gap-1.5 pr-1 @md:flex @md:flex-wrap @md:items-center"
      >
        <span id={projectsLabelId} className="col-span-2 text-xs text-muted-foreground @md:mr-0.5">
          {m.inbox_create_in()}
        </span>
        {buttonProjects.map((project) => (
          <Toolbar.Button key={project?.id ?? null} asChild>
            <Button
              variant="outline"
              size="xs"
              className={PROJECT_BUTTON_CLASS_NAME}
              onClick={() => createInProject(project?.id)}
            >
              <TaskProjectLabel project={project} />
            </Button>
          </Toolbar.Button>
        ))}
        {menuProjects.length > 0 && (
          <OtherProjectsMenu projects={menuProjects} onProjectChoose={createInProject} />
        )}
      </Toolbar.Root>
    </div>
  );
}
