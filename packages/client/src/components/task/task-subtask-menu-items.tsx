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
  MenuItem,
  onSubtaskAdd,
  onParentTaskChoose,
}: {
  task: Pick<TaskSummary, "id" | "parentTask" | "subtaskProgress">;
  MenuItem: ComponentType<{ onSelect: () => void; children: ReactNode }>;
  onSubtaskAdd: () => void;
  onParentTaskChoose: () => void;
}) {
  const changeParentTask = useParentTaskMutation(task.id);
  return (
    <>
      {canHaveSubtasks(task) && (
        <MenuItem onSelect={onSubtaskAdd}>
          <IconSubtask aria-hidden />
          {m.subtask_add()}
        </MenuItem>
      )}
      {canHaveParentTask(task) && (
        <MenuItem onSelect={onParentTaskChoose}>
          <IconCornerLeftUp aria-hidden />
          {getChooseParentTaskLabel(task)}
        </MenuItem>
      )}
      {task.parentTask !== null && (
        <MenuItem onSelect={() => changeParentTask.mutate(null)}>
          <IconCircleMinus aria-hidden />
          {m.parent_task_remove()}
        </MenuItem>
      )}
    </>
  );
}
