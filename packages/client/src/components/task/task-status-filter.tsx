import { cn } from "cn";
import { StatusIcon } from "@/components/status-icon";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { STATUS_LABELS } from "@/lib/format";
import { ACTIVE_STATUSES_BY_URGENCY, type ActiveTaskStatus } from "@/lib/view-filters";
import { m } from "@/paraglide/messages.js";

// What a view lists once it goes down to a status.
const LISTED_STATUSES_LABELS: Record<ActiveTaskStatus, string> = {
  IN_PROGRESS: STATUS_LABELS.IN_PROGRESS,
  TODO: m.task_list_in_progress_and_todo(),
  BACKLOG: m.task_list_all(),
};

function isActiveTaskStatus(value: string): value is ActiveTaskStatus {
  return Object.hasOwn(LISTED_STATUSES_LABELS, value);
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
  const lastListedIndex = ACTIVE_STATUSES_BY_URGENCY.indexOf(lastListedStatus);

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
      {ACTIVE_STATUSES_BY_URGENCY.map((status, index) => (
        <ToggleGroupItem
          key={status}
          value={status}
          title={LISTED_STATUSES_LABELS[status]}
          className={cn(
            "flex-auto gap-1.5 group-data-[spacing=0]/toggle-group:px-2.5",
            index <= lastListedIndex
              ? "bg-input/60 text-foreground hover:bg-input/60 data-[state=on]:bg-input/60"
              : "text-muted-foreground hover:bg-transparent [&>svg]:opacity-40",
            index === lastListedIndex && "group-data-[spacing=0]/toggle-group:rounded-r-md",
          )}
        >
          <StatusIcon status={status} />
          {STATUS_LABELS[status]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
