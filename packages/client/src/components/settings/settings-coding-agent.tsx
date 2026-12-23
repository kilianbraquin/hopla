import {
  CLAUDE_CODE_SETUP_WORKFLOW_COMMAND,
  SETUP_WORKFLOW_PROMPT_NAME,
} from "@hopla/backend/coding-agent-setup";
import { ClaudeCodeCommand, InlineCopyableCode } from "@/components/copyable-code";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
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
        </SettingsSurface>
      </SettingsSection>
    </div>
  );
}
