import { cn } from "cn";
import { type ActiveTaskStatus, TaskStatusLabel } from "@/components/task/task-status-controls";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_LABELS } from "@/lib/format";
import { ACTIVE_STATUSES_BY_SORTING_RANK } from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

const LABELS_BY_LAST_LISTED_STATUS: Record<ActiveTaskStatus, string> = {
  IN_PROGRESS: STATUS_LABELS.IN_PROGRESS,
  TODO: m.task_list_in_progress_and_todo(),
  BACKLOG: m.task_list_all(),
};

function isActiveTaskStatus(value: string): value is ActiveTaskStatus {
  return Object.hasOwn(LABELS_BY_LAST_LISTED_STATUS, value);
}

export function TaskStatusFilter({
  lastListedStatus,
  onLastListedStatusChange,
  className,
}: {
  lastListedStatus: ActiveTaskStatus;
  onLastListedStatusChange: (status: ActiveTaskStatus) => void;
  className: string;
}) {
  const lastListedIndex = ACTIVE_STATUSES_BY_SORTING_RANK.indexOf(lastListedStatus);

  // The group gives an empty value when the last listed status is pressed again.
  function changeLastListedStatus(selectedValue: string) {
    if (isActiveTaskStatus(selectedValue)) {
      onLastListedStatusChange(selectedValue);
    }
  }

  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={0}
      value={lastListedStatus}
      onValueChange={changeLastListedStatus}
      aria-label={m.label_status()}
      className={cn("bg-input/30 ring-1 ring-border ring-inset", className)}
    >
      {ACTIVE_STATUSES_BY_SORTING_RANK.map((status, index) => (
        <ToggleGroupItem
          key={status}
          value={status}
          title={LABELS_BY_LAST_LISTED_STATUS[status]}
          className={cn(
            "flex-auto gap-1.5 group-data-[spacing=0]/toggle-group:px-2.5",
            index <= lastListedIndex
              ? "bg-input/60 text-foreground hover:bg-input/60 data-[state=on]:bg-input/60"
              : "text-muted-foreground hover:bg-transparent [&>svg]:opacity-40",
            status === lastListedStatus && "group-data-[spacing=0]/toggle-group:rounded-r-md",
          )}
        >
          <TaskStatusLabel status={status} />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
