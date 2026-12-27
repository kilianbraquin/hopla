import {
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "@hopla/backend/coding-agent-setup";
import { SETUP_WORKFLOW_PROMPT } from "@hopla/backend/setup-workflow-prompt";
import { IconCopy, IconRobot } from "@tabler/icons-react";
import { ClaudeCodeCommand, copyText, InlineCopyableCode } from "@/components/copyable-code";
import {
  SettingsRow,
  SettingsSection,
  SettingsSurface,
} from "@/components/settings/settings-surface";
import { Button } from "@/components/ui/button";
import { CLAUDE_CODE_MCP_SERVER_COMMAND, MCP_SERVER_URL } from "@/lib/coding-agent-setup";
import { m } from "@/paraglide/messages.js";

export function CodingAgentSetup() {
  return (
    <div className="flex flex-col gap-7">
      <SettingsSection
        title={m.settings_mcp_server()}
        description={
          <>
            {m.settings_mcp_server_description()} <InlineCopyableCode code={MCP_SERVER_URL} />
          </>
        }
      >
        <SettingsSurface>
          <ClaudeCodeCommand command={CLAUDE_CODE_MCP_SERVER_COMMAND} />
        </SettingsSurface>
      </SettingsSection>
      <SettingsSection
        title={m.settings_workflow()}
        description={m.settings_workflow_description({ prompt: SETUP_WORKFLOW_PROMPT_NAME })}
      >
        <SettingsSurface>
          <ClaudeCodeCommand command={CLAUDE_CODE_SETUP_WORKFLOW_COMMAND} />
          <SettingsRow icon={<IconRobot aria-hidden />} label={m.settings_workflow_other_agent()}>
            <Button variant="outline" size="sm" onClick={() => copyText(SETUP_WORKFLOW_PROMPT)}>
              <IconCopy aria-hidden />
              {m.settings_workflow_copy_prompt()}
            </Button>
          </SettingsRow>
        </SettingsSurface>
      </SettingsSection>
    </div>
  );
}
