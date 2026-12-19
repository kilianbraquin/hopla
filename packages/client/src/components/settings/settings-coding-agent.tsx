import type { ReactNode } from "react";
import { ClaudeCodeCommand, InlineCopyableCode } from "@/components/copyable-code";
import { ProjectDescriptionsSetting } from "@/components/settings/settings-project-descriptions";
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from "@/components/ui/item";
import {
  CLAUDE_CODE_MCP_SERVER_COMMAND,
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  MCP_SERVER_URL,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "@/lib/coding-agent-setup";
import { m } from "@/paraglide/messages.js";

function SetupItem({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <Item variant="outline" role="listitem">
      <ItemContent>
        <ItemTitle>{title}</ItemTitle>
        <ItemDescription className="line-clamp-none">{description}</ItemDescription>
      </ItemContent>
      {children}
    </Item>
  );
}

export function CodingAgentSetup() {
  return (
    <ItemGroup className="gap-2.5">
      <SetupItem
        title={m.settings_mcp_server()}
        description={
          <>
            {m.settings_mcp_server_description()} <InlineCopyableCode code={MCP_SERVER_URL} />
          </>
        }
      >
        <ClaudeCodeCommand command={CLAUDE_CODE_MCP_SERVER_COMMAND} className="basis-full" />
      </SetupItem>
      <SetupItem
        title={m.settings_workflow()}
        description={m.settings_workflow_description({ prompt: SETUP_WORKFLOW_PROMPT_NAME })}
      >
        <ClaudeCodeCommand command={CLAUDE_CODE_SETUP_WORKFLOW_COMMAND} className="basis-full" />
      </SetupItem>
      <ProjectDescriptionsSetting />
    </ItemGroup>
  );
}
