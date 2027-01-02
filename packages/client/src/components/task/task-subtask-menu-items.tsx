import { IconCircleMinus, IconCornerLeftUp, IconSubtask } from "@tabler/icons-react";
import type { ComponentType, ReactNode } from "react";
import {
  getChooseParentTaskLabel,
  useParentTaskMutation,
} from "@/components/task/task-parent-task-controls";
import type { TaskSummary } from "@/lib/api";
import { canHaveParentTask, canHaveSubtasks } from "@/lib/parent-tasks";
import { m } from "@/paraglide/messages.js";

export function TaskSubtaskMenuItems({
  task,
  isParentTaskShown,
  MenuItem,
  onSubtaskAdd,
  onParentTaskChoose,
}: {
  task: Pick<TaskSummary, "id" | "parentTask" | "subtaskProgress">;
  isParentTaskShown: boolean;
  MenuItem: ComponentType<{ onSelect: () => void; children: ReactNode }>;
  onSubtaskAdd: () => void;
  onParentTaskChoose: () => void;
}) {
  const changeParentTask = useParentTaskMutation(task.id);
  // Nothing would tell which parent task is changed where it is not shown.
  const canChangeParentTask = task.parentTask === null || isParentTaskShown;

  return (
    <>
      {canHaveSubtasks(task) && (
        <MenuItem onSelect={onSubtaskAdd}>
          <IconSubtask aria-hidden />
          {m.subtask_add()}
        </MenuItem>
      )}
      {canHaveParentTask(task) && canChangeParentTask && (
        <MenuItem onSelect={onParentTaskChoose}>
          <IconCornerLeftUp aria-hidden />
          {getChooseParentTaskLabel(task)}
        </MenuItem>
      )}
      {task.parentTask !== null && canChangeParentTask && (
        <MenuItem onSelect={() => changeParentTask.mutate(null)}>
          <IconCircleMinus aria-hidden />
          {m.parent_task_remove()}
        </MenuItem>
      )}
    </>
  );
}
