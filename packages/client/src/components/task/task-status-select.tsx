import { TaskPropertySelectTrigger } from "@/components/task/task-property-select-trigger";
import { TaskStatusPill } from "@/components/task/task-reference-pill";
import { TaskStatusOptions, useTaskStatusControls } from "@/components/task/task-status-controls";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectSeparator,
  SelectValue,
} from "@/components/ui/select";
import type { TaskDetails, TaskStatus } from "@/lib/api";
import { ACTIVE_STATUSES, ARCHIVED_STATUSES, STATUS_LABELS } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

function StatusSelect({
  status,
  onStatusChange,
}: {
  status: TaskStatus;
  onStatusChange: (selectedStatus: string) => void;
}) {
  return (
    <Select value={status} onValueChange={onStatusChange}>
      <TaskPropertySelectTrigger
        aria-label={m.status_edit_current({ status: STATUS_LABELS[status] })}
      >
        <SelectValue>
          <TaskStatusPill status={status} />
        </SelectValue>
      </TaskPropertySelectTrigger>
      <SelectContent>
        <SelectGroup>
          <TaskStatusOptions statuses={ACTIVE_STATUSES} RadioItem={SelectItem} />
          <SelectSeparator />
          <TaskStatusOptions statuses={ARCHIVED_STATUSES} RadioItem={SelectItem} />
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function TaskStatusSelect({ task }: { task: Pick<TaskDetails, "id" | "status" | "links"> }) {
  const { status, changeStatus } = useTaskStatusControls(task);
  return <StatusSelect status={status} onStatusChange={changeStatus} />;
}
