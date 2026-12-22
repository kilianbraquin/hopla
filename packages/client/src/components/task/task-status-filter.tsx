import { cn } from "cn";
import { type OpenTaskStatus, TaskStatusLabel } from "@/components/task/task-status-controls";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_LABELS } from "@/lib/format";
import { OPEN_STATUSES_BY_URGENCY } from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

// What a view lists once it goes down to a status.
const LISTED_STATUSES_LABELS: Record<OpenTaskStatus, string> = {
  IN_PROGRESS: STATUS_LABELS.IN_PROGRESS,
  TODO: m.task_list_in_progress_and_todo(),
  BACKLOG: m.task_list_all(),
};

function isOpenTaskStatus(value: string): value is OpenTaskStatus {
  return Object.hasOwn(LISTED_STATUSES_LABELS, value);
}

export function TaskStatusFilter({
  lastListedStatus,
  onLastListedStatusChange,
  className,
}: {
  lastListedStatus: OpenTaskStatus;
  onLastListedStatusChange: (status: OpenTaskStatus) => void;
  className: string;
}) {
  const lastListedIndex = OPEN_STATUSES_BY_URGENCY.indexOf(lastListedStatus);

  // The group gives an empty value when the last listed status is pressed again.
  function changeLastListedStatus(selectedValue: string) {
    if (isOpenTaskStatus(selectedValue)) {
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
      {OPEN_STATUSES_BY_URGENCY.map((status, index) => (
        <ToggleGroupItem
          key={status}
          value={status}
          title={LISTED_STATUSES_LABELS[status]}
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
