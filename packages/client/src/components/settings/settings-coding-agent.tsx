import { CODING_AGENT_MESSAGES } from "@hopla/backend/coding-agent-setup";
import { CodingAgentMessage } from "@/components/copyable-code";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { MCP_SERVER_URL } from "@/lib/coding-agent-setup";
import { m } from "@/paraglide/messages.js";
import { getLocale } from "@/paraglide/runtime.js";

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
