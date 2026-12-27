import { CODING_AGENT_MESSAGES, MCP_SERVER_PATH } from "@hopla/backend/coding-agent-setup";
import { CodingAgentMessage } from "@/components/copyable-code";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

// The backend serves the MCP server on the origin of the application.
const MCP_SERVER_URL = `${window.location.origin}${MCP_SERVER_PATH}`;

const MESSAGES = CODING_AGENT_MESSAGES[getLocale()];

export function CodingAgentSetup() {
  return (
    <div className="flex flex-col gap-7">
      <SettingsSection
        title={m.settings_agent_connection()}
        description={m.settings_agent_connection_description()}
      >
        <SettingsSurface>
          <CodingAgentMessage message={MESSAGES.connection(MCP_SERVER_URL)} />
        </SettingsSurface>
      </SettingsSection>
      <SettingsSection
        title={m.settings_agent_workflow()}
        description={m.settings_agent_workflow_description()}
      >
        <SettingsSurface>
          <CodingAgentMessage message={MESSAGES.workflow} />
        </SettingsSurface>
      </SettingsSection>
    </div>
  );
}
