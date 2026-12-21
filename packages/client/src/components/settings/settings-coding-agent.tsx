import type { ReactNode } from "react";
import { ClaudeCodeCommand, InlineCopyableCode } from "@/components/copyable-code";
import { ProjectDescriptions } from "@/components/project-descriptions";
import { SettingsSurface } from "@/components/settings/settings-surface";
import {
  CLAUDE_CODE_MCP_SERVER_COMMAND,
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  MCP_SERVER_URL,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "@/lib/coding-agent-setup";
import { m } from "@/paraglide/messages.js";

function SetupStep({
  number,
  title,
  description,
  children,
}: {
  number: number;
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <li className="flex gap-3 p-4">
      <span
        className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted font-medium tabular-nums"
        aria-hidden
      >
        {number}
      </span>
      <div className="grid min-w-0 flex-1 gap-3 pt-1">
        <div>
          <h2 className="font-medium">{title}</h2>
          <p className="text-muted-foreground">{description}</p>
        </div>
        {children}
      </div>
    </li>
  );
}

export function CodingAgentSetup() {
  return (
    <div className="flex flex-col gap-7">
      <SettingsSurface>
        <ol className="divide-y divide-border/60">
          <SetupStep
            number={1}
            title={m.settings_mcp_server()}
            description={
              <>
                {m.settings_mcp_server_description()} <InlineCopyableCode code={MCP_SERVER_URL} />
              </>
            }
          >
            <ClaudeCodeCommand command={CLAUDE_CODE_MCP_SERVER_COMMAND} />
          </SetupStep>
          <SetupStep
            number={2}
            title={m.settings_workflow()}
            description={m.settings_workflow_description({ prompt: SETUP_WORKFLOW_PROMPT_NAME })}
          >
            <ClaudeCodeCommand command={CLAUDE_CODE_SETUP_WORKFLOW_COMMAND} />
          </SetupStep>
        </ol>
      </SettingsSurface>
      <ProjectDescriptions />
    </div>
  );
}
