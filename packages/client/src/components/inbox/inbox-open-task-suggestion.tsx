import { IconChevronDown, IconExternalLink, IconX } from "@tabler/icons-react";
import { cn } from "cn";
import { type KeyboardEvent, type RefObject, useEffect, useId, useRef } from "react";
import { InboxRowAction, PENDING_ROW_CLASS_NAME } from "@/components/inbox/inbox-section";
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
import { useCreateSuggestedTask, useIgnoreTaskSuggestions } from "@/lib/inbox-task-suggestions";
import { useProjects } from "@/lib/projects";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

const MAXIMUM_PROJECT_BUTTON_COUNT = 6;
const TYPING_PAUSE_IN_MILLISECONDS = 800;

// Two columns of targets for a finger in a narrow dialog, a line of small buttons in a wide one.
const PROJECT_BUTTON_CLASS_NAME =
  "min-w-0 justify-start pointer-coarse:h-10 pointer-coarse:px-3 pointer-coarse:text-sm @md:max-w-44 [&_svg]:size-3.5! pointer-coarse:[&_svg]:size-4!";

const nameCollator = new Intl.Collator(getLocale(), { usage: "search", sensitivity: "base" });

function startsWith(name: string, typedText: string): boolean {
  return nameCollator.compare(name.slice(0, typedText.length), typedText) === 0;
}

function useTypedText() {
  const typed = useRef({ text: "", at: 0 });

  return (event: KeyboardEvent) => {
    const isContinued = event.timeStamp - typed.current.at < TYPING_PAUSE_IN_MILLISECONDS;
    const text = isContinued ? typed.current.text + event.key : event.key;
    typed.current = { text, at: event.timeStamp };
    return text;
  };
}

function isTypedCharacter({ key, metaKey, ctrlKey, altKey }: KeyboardEvent): boolean {
  return key.length === 1 && key !== " " && !metaKey && !ctrlKey && !altKey;
}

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
        <Button variant="outline" size="xs" className={PROJECT_BUTTON_CLASS_NAME}>
          {m.inbox_create_in_other_project()}
          <IconChevronDown aria-hidden className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-auto max-w-72"
        // React gives the keys of a menu to the row it opens from too, which has its own.
        onKeyDown={(event) => event.stopPropagation()}
      >
        {projects.map((project) => (
          <DropdownMenuItem key={project.id} onSelect={() => onProjectChoose(project.id)}>
            <TaskProjectLabel project={project} />
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function OpenTaskSuggestion({
  integrationId,
  suggestion,
  linkRef,
}: {
  integrationId: SynchronizedIntegrationId;
  suggestion: TaskSuggestion;
  linkRef: RefObject<HTMLAnchorElement | null>;
}) {
  const create = useCreateSuggestedTask(integrationId);
  const ignore = useIgnoreTaskSuggestions();
  const [readLink] = useReadLinksOfEnabledIntegrations([suggestion.url]);
  const { buttonProjects, menuProjects } = useProjectChoices();
  const readTypedText = useTypedText();
  const rowRef = useRef<HTMLDivElement>(null);
  const projectButtonsRef = useRef<HTMLDivElement>(null);
  const projectsLabelId = useId();
  const isPending = create.isPending || ignore.isPending;
  const lastWordIndex = suggestion.title.lastIndexOf(" ") + 1;

  // The whole row comes in sight, as its projects are what it opens for.
  useEffect(() => {
    linkRef.current?.focus({ preventScroll: true });
    rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [linkRef]);

  function createInProject(projectId?: number) {
    if (!isPending) {
      create.mutate({ suggestion, projectId });
    }
  }

  function ignoreSuggestion() {
    if (!isPending) {
      ignore.mutate([suggestion.url]);
    }
  }

  function focusProjectButton(index: number) {
    projectButtonsRef.current?.querySelectorAll("button")[index]?.focus();
  }

  function focusNextProjectButton(step: 1 | -1) {
    const buttons = [...(projectButtonsRef.current?.querySelectorAll("button") ?? [])];
    const focusedIndex = buttons.findIndex((button) => button === document.activeElement);
    focusProjectButton(Math.min(Math.max(focusedIndex + step, 0), buttons.length - 1));
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      focusNextProjectButton(event.key === "ArrowRight" ? 1 : -1);
    } else if (event.key === "Backspace" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      ignoreSuggestion();
    } else if (isTypedCharacter(event)) {
      const typedText = readTypedText(event);
      focusProjectButton(
        buttonProjects.findIndex((project) =>
          startsWith(project?.name ?? m.no_project(), typedText),
        ),
      );
    }
  }

  return (
    <div
      ref={rowRef}
      role="listitem"
      aria-busy={isPending}
      className={cn(
        // The margins keep the row off the title of its section, which stays over the rows.
        "-mx-2 my-1 flex scroll-mt-14 scroll-mb-3 flex-col gap-2.5 rounded-lg bg-muted/50 py-2 pr-1 pl-2 text-sm ring-1 ring-border",
        isPending && PENDING_ROW_CLASS_NAME,
      )}
      onKeyDown={handleKeyDown}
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
        <InboxRowAction
          label={m.inbox_ignore()}
          icon={<IconX aria-hidden />}
          onClick={ignoreSuggestion}
        />
      </div>
      <div
        ref={projectButtonsRef}
        role="group"
        aria-labelledby={projectsLabelId}
        className="grid grid-cols-2 gap-1.5 pr-1 @md:flex @md:flex-wrap @md:items-center"
      >
        <span id={projectsLabelId} className="col-span-2 text-xs text-muted-foreground @md:mr-0.5">
          {m.inbox_create_in()}
        </span>
        {buttonProjects.map((project) => (
          <Button
            key={project?.id ?? null}
            variant="outline"
            size="xs"
            className={PROJECT_BUTTON_CLASS_NAME}
            onClick={(event) => {
              // The second click of a double click would be one on the suggestion that opens next.
              if (event.detail <= 1) {
                createInProject(project?.id);
              }
            }}
          >
            <TaskProjectLabel project={project} />
          </Button>
        ))}
        {menuProjects.length > 0 && (
          <OtherProjectsMenu projects={menuProjects} onProjectChoose={createInProject} />
        )}
      </div>
    </div>
  );
}
