import { useSettings } from "@/lib/settings";
import { formatTaskReference } from "@/lib/task-reference";

export const TASK_PLACEHOLDER = "{task}";

export function useTaskNewSessionPrompt(taskId: number): string | undefined {
  return useSettings()?.newSessionPrompt.replaceAll(TASK_PLACEHOLDER, formatTaskReference(taskId));
}
