import { WorkingDirectoryActions } from "@/components/working-directory-actions";
import type { TaskSummary } from "@/lib/api";
import { useTaskNewSessionPrompt } from "@/lib/new-session-prompt";
import { useIsIntegrationEnabled } from "@/lib/settings";

export function TaskWorkingDirectoryActions({
  task,
}: {
  task: Pick<TaskSummary, "id" | "project">;
}) {
  const newSessionPrompt = useTaskNewSessionPrompt(task.id);
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  // Unmounted, not left empty: its dialog would still count as open, and no other one could open.
  if (task.project === null || !isClaudeCodeEnabled) {
    return null;
  }
  return <WorkingDirectoryActions project={task.project} claudePrompt={newSessionPrompt} />;
}
