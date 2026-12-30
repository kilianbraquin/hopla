import { SignalKindsSection } from "@/components/settings/settings-signal-kinds";
import { TaskSuggestionKindsSection } from "@/components/settings/settings-task-suggestion-kinds";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";

export function InboxSections({ integrationId }: { integrationId: SynchronizedIntegrationId }) {
  return (
    <>
      <TaskSuggestionKindsSection integrationId={integrationId} />
      <SignalKindsSection integrationId={integrationId} />
    </>
  );
}
