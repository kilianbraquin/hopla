import { IconSettings, IconX } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { ClaudeCodeCommand, InlineCopyableCode } from "@/components/copyable-code";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { NEW_TASK_HOTKEY } from "@/components/task/new-task-dialog";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  CLAUDE_CODE_MCP_SERVER_COMMAND,
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  MCP_SERVER_URL,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "@/lib/coding-agent-setup";
import { SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";
import { useUpdateSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

function GuideStep({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description: ReactNode;
  children?: ReactNode;
}) {
  return (
    <li className="flex gap-3 border-t py-3 last:pb-0">
      <span
        className="flex size-5 shrink-0 items-center justify-center rounded-full text-xs text-muted-foreground ring-1 ring-border ring-inset"
        aria-hidden
      >
        {number}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="text-sm leading-5 font-medium">{title}</h3>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
        {children}
      </div>
    </li>
  );
}

export function GettingStartedGuide() {
  const updateSettings = useUpdateSettings();

  return (
    <section className="rounded-lg border p-4">
      <header className="mb-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">{m.getting_started_title()}</h2>
          <p className="mt-0.5 text-sm text-muted-foreground">{m.getting_started_description()}</p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="-mt-1 -mr-1"
              aria-label={m.getting_started_hide()}
              onClick={() => updateSettings.mutate({ isGettingStartedGuideHidden: true })}
            >
              <IconX aria-hidden />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{m.getting_started_hide()}</TooltipContent>
        </Tooltip>
      </header>
      {/* Numbered rather than checked: Hopla cannot tell whether a workflow was chosen or which
          integrations are wanted, and a list checked in part passes for one it verifies. */}
      <ol>
        <GuideStep
          number={1}
          title={m.getting_started_agent()}
          description={
            <>
              {m.getting_started_agent_description()} <InlineCopyableCode code={MCP_SERVER_URL} />
            </>
          }
        >
          <ClaudeCodeCommand command={CLAUDE_CODE_MCP_SERVER_COMMAND} className="mt-2" />
        </GuideStep>
        <GuideStep
          number={2}
          title={m.getting_started_workflow()}
          description={m.getting_started_workflow_description({
            prompt: SETUP_WORKFLOW_PROMPT_NAME,
          })}
        >
          <ClaudeCodeCommand command={CLAUDE_CODE_SETUP_WORKFLOW_COMMAND} className="mt-2" />
        </GuideStep>
        <GuideStep
          number={3}
          title={m.getting_started_first_task()}
          description={
            <>
              {m.getting_started_first_task_description()} <HotkeyKeys hotkey={NEW_TASK_HOTKEY} />
            </>
          }
        />
        <GuideStep
          number={4}
          title={m.getting_started_integrations()}
          description={m.getting_started_integrations_description()}
        >
          <ButtonGroup className="mt-2 rounded-md bg-input/30 ring-1 ring-border ring-inset">
            <Button asChild variant="ghost" size="sm" className="gap-1.5 px-2.5">
              <Link to={SETTINGS_INTEGRATIONS_URL}>
                <IconSettings aria-hidden />
                {m.getting_started_settings_open()}
              </Link>
            </Button>
          </ButtonGroup>
        </GuideStep>
      </ol>
    </section>
  );
}
