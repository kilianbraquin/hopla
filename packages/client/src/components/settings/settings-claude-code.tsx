import { useState } from "react";
import { IntegrationCard } from "@/components/settings/settings-integration-card";
import { WorkingDirectoriesOption } from "@/components/settings/settings-working-directories";
import { SingleFieldDialog } from "@/components/single-field-dialog";
import { Button } from "@/components/ui/button";
import { ItemFooter } from "@/components/ui/item";
import ClaudeIcon from "@/icons/brands/claude.svg?react";
import { updateSettings } from "@/lib/api";
import { CLAUDE_ORANGE } from "@/lib/brand-colors";
import { TASK_PLACEHOLDER } from "@/lib/new-session-prompt";
import { useSettings } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

function isNewSessionPrompt(prompt: string): boolean {
  return prompt !== "";
}

function NewSessionPromptOption() {
  const newSessionPrompt = useSettings()?.newSessionPrompt;
  const [isEditing, setIsEditing] = useState(false);

  if (newSessionPrompt === undefined) {
    return null;
  }
  const description = m.integration_claude_code_new_session_prompt_description({
    placeholder: TASK_PLACEHOLDER,
  });

  return (
    <ItemFooter className="flex-wrap border-t pt-3.5">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id="new-session-prompt-label">{m.integration_claude_code_new_session_prompt()}</span>
        <span className="text-muted-foreground">{description}</span>
      </div>
      <Button
        variant="outline"
        size="sm"
        onClick={() => setIsEditing(true)}
        aria-describedby="new-session-prompt-label"
      >
        {m.action_edit()}
      </Button>
      <p className="basis-full rounded-md bg-input/30 px-2.5 py-2 whitespace-pre-wrap wrap-break-word ring-1 ring-border ring-inset">
        {newSessionPrompt}
      </p>
      <SingleFieldDialog
        open={isEditing}
        onOpenChange={setIsEditing}
        heading={m.integration_claude_code_new_session_prompt_edit()}
        fieldLabel={m.integration_claude_code_new_session_prompt()}
        fieldType="multiline"
        hint={description}
        submitLabel={m.action_save()}
        initialValue={newSessionPrompt}
        isValid={isNewSessionPrompt}
        // The space after the default prompt leaves the cursor where the request starts.
        trimsValue={false}
        save={(prompt) => updateSettings({ newSessionPrompt: prompt })}
        describeFailure={() => m.settings_update_failed()}
      />
    </ItemFooter>
  );
}

export function ClaudeCodeIntegration() {
  return (
    <IntegrationCard
      id="claude-code"
      name="Claude Code"
      icon={ClaudeIcon}
      iconClassName={CLAUDE_ORANGE}
    >
      <NewSessionPromptOption />
      <WorkingDirectoriesOption />
    </IntegrationCard>
  );
}
