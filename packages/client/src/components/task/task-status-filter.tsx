import { cn } from "cn";
import { type ActiveTaskStatus, TaskStatusLabel } from "@/components/task/task-status-controls";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_LABELS } from "@/lib/format";
import { ACTIVE_STATUSES_BY_SORTING_RANK } from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

const LABELS_BY_SELECTED_STATUS: Record<ActiveTaskStatus, string> = {
  IN_PROGRESS: STATUS_LABELS.IN_PROGRESS,
  NEXT: m.task_list_in_progress_and_next(),
  BACKLOG: m.task_list_all(),
};

function isActiveTaskStatus(value: string): value is ActiveTaskStatus {
  return Object.hasOwn(LABELS_BY_SELECTED_STATUS, value);
}

export function TaskStatusFilter({
  selectedStatus,
  listedStatuses,
  onSelectedStatusChange,
  className,
}: {
  selectedStatus: ActiveTaskStatus;
  listedStatuses: ActiveTaskStatus[];
  onSelectedStatusChange: (status: ActiveTaskStatus) => void;
  className: string;
}) {
  // The group gives an empty value when the selected status is pressed again.
  function changeSelectedStatus(selectedValue: string) {
    if (isActiveTaskStatus(selectedValue)) {
      onSelectedStatusChange(selectedValue);
    }
  }

  return (
    <ToggleGroup
      type="single"
      size="sm"
      spacing={0}
      value={selectedStatus}
      onValueChange={changeSelectedStatus}
      aria-label={m.label_status()}
      className={cn("ring-1 ring-border ring-inset", className)}
    >
      {ACTIVE_STATUSES_BY_SORTING_RANK.map((status) => (
        <ToggleGroupItem
          key={status}
          value={status}
          title={LABELS_BY_SELECTED_STATUS[status]}
          className={cn(
            "flex-auto gap-1.5 group-data-[spacing=0]/toggle-group:px-2.5",
            listedStatuses.includes(status)
              ? "bg-input/30 text-foreground/80 hover:bg-input/30 data-[state=on]:bg-input/30"
              : "text-muted-foreground hover:bg-transparent [&>svg]:opacity-40",
            status === selectedStatus &&
              "group-data-[spacing=0]/toggle-group:rounded-r-md hover:text-foreground/80",
          )}
        >
          <TaskStatusLabel status={status} />
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
