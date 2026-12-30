import { useState } from "react";
import { flushSync } from "react-dom";
import type { SettingsIntegration } from "@/components/settings/settings-integration";
import {
  SettingsLinkRow,
  SettingsSection,
  SettingsSurface,
} from "@/components/settings/settings-surface";
import { Textarea } from "@/components/ui/textarea";
import ClaudeIcon from "@/icons/brands/claude.svg?react";
import { CLAUDE_ORANGE } from "@/lib/brand-colors";
import { TASK_PLACEHOLDER } from "@/lib/new-session-prompt";
import { useIsIntegrationEnabled, useSettings, useUpdateSettings } from "@/lib/settings";
import { SETTINGS_PROJECTS_URL } from "@/lib/settings-page";
import { m } from "@/paraglide/messages.js";

function NewSessionPromptField({ newSessionPrompt }: { newSessionPrompt: string }) {
  const updateSettings = useUpdateSettings();
  const [draft, setDraft] = useState<string | null>(null);

  function saveDraft() {
    if (draft === null) {
      return;
    }
    setDraft(null);
    if (draft.trim() === "" || draft === newSessionPrompt) {
      return;
    }
    // Saved as it is typed: the space after the default prompt leaves the cursor where the
    // request starts.
    updateSettings.mutate(
      { newSessionPrompt: draft },
      { onError: () => setDraft((currentDraft) => currentDraft ?? draft) },
    );
  }

  return (
    <Textarea
      aria-label={m.integration_claude_code_new_session_prompt()}
      spellCheck={false}
      rows={1}
      className="min-h-0 resize-none"
      value={draft ?? newSessionPrompt}
      onChange={(event) => setDraft(event.target.value)}
      onBlur={saveDraft}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          // The blur must find no draft left to save.
          flushSync(() => setDraft(null));
          event.currentTarget.blur();
        }
      }}
    />
  );
}

function ClaudeCodeOptions() {
  const newSessionPrompt = useSettings()?.newSessionPrompt;
  const isEnabled = useIsIntegrationEnabled("claude-code");

  if (!isEnabled) {
    return <p className="px-1 text-sm text-muted-foreground">{m.integration_disabled_hint()}</p>;
  }

  return (
    <>
      <SettingsSection
        title={m.integration_claude_code_new_session_prompt()}
        description={m.integration_claude_code_new_session_prompt_description({
          placeholder: TASK_PLACEHOLDER,
        })}
      >
        {newSessionPrompt !== undefined && (
          <NewSessionPromptField newSessionPrompt={newSessionPrompt} />
        )}
      </SettingsSection>
      <SettingsSection
        title={m.working_directories()}
        description={m.working_directories_description()}
      >
        <SettingsSurface>
          <SettingsLinkRow to={SETTINGS_PROJECTS_URL}>
            <span className="min-w-0 flex-1">{m.working_directories_choose_by_project()}</span>
          </SettingsLinkRow>
        </SettingsSurface>
      </SettingsSection>
    </>
  );
}

export const CLAUDE_CODE_INTEGRATION: SettingsIntegration = {
  id: "claude-code",
  name: "Claude Code",
  summary: m.integration_claude_code_summary(),
  icon: ClaudeIcon,
  iconClassName: CLAUDE_ORANGE,
  Options: ClaudeCodeOptions,
};
