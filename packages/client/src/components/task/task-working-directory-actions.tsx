import { WorkingDirectoryActions } from "@/components/working-directory-actions";
import type { TaskSummary } from "@/lib/api";
import { useTaskNewSessionPrompt } from "@/lib/new-session-prompt";

export function TaskWorkingDirectoryActions({
  task,
}: {
  task: Pick<TaskSummary, "id" | "project">;
}) {
  const newSessionPrompt = useTaskNewSessionPrompt(task.id);
  if (task.project === null) {
    return null;
  }
  return <WorkingDirectoryActions projectId={task.project.id} claudePrompt={newSessionPrompt} />;
}
