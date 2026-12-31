import {
  getChooseParentTaskLabel,
  useParentTaskMutation,
} from "@/components/task/task-parent-task-controls";
import { TaskPicker, TaskPickerDialog } from "@/components/task/task-picker";
import type { TaskSummary } from "@/lib/api";
import { canHaveSubtasks } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

type TaskProps = { task: Pick<TaskSummary, "id" | "project" | "parentTask"> };

// The tasks that already have subtasks are the likely ones, and more so in the project of the task.
function rankCandidate(candidate: TaskSummary, task: TaskProps["task"]): number {
  if (candidate.subtaskProgress === null) {
    return 2;
  }
  return candidate.project?.id === task.project?.id ? 0 : 1;
}

export function TaskParentTaskPicker({ task, onPicked }: TaskProps & { onPicked: () => void }) {
  const changeParentTask = useParentTaskMutation(task.id);
  return (
    <TaskPicker
      placeholder={m.parent_task_search_placeholder()}
      keepCandidates={(tasks) =>
        tasks.filter(
          (candidate) =>
            candidate.id !== task.id &&
            candidate.id !== task.parentTask?.id &&
            canHaveSubtasks(candidate),
        )
      }
      sortWithoutQuery={(candidates) =>
        candidates.toSorted((a, b) => rankCandidate(a, task) - rankCandidate(b, task))
      }
      onPick={(parentTaskId) => {
        changeParentTask.mutate(parentTaskId);
        onPicked();
      }}
    />
  );
}

export function TaskParentTaskPickerDialog({
  task,
  open,
  onOpenChange,
}: TaskProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <TaskPickerDialog
      title={getChooseParentTaskLabel(task)}
      open={open}
      onOpenChange={onOpenChange}
    >
      <TaskParentTaskPicker task={task} onPicked={() => onOpenChange(false)} />
    </TaskPickerDialog>
  );
}
