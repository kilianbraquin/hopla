import { TaskListMenu } from "@/components/task/task-list-menu";
import { DropdownMenuRadioGroup, DropdownMenuRadioItem } from "@/components/ui/dropdown-menu";
import { parseTaskSorting, TASK_SORTING_OPTIONS, type TaskSorting } from "@/lib/task-display";
import { m } from "@/paraglide/messages.js";
import { IconArrowsSort } from "@tabler/icons-react";

export function TaskSortingMenu({
  sorting,
  onSortingChange,
}: {
  sorting: TaskSorting;
  onSortingChange: (sorting: TaskSorting) => void;
}) {
  return (
    <TaskListMenu icon={<IconArrowsSort aria-hidden />} label={m.task_list_sort()} isIconOnly>
      <DropdownMenuRadioGroup
        value={sorting}
        onValueChange={(selectedValue) => onSortingChange(parseTaskSorting(selectedValue))}
      >
        {TASK_SORTING_OPTIONS.map((option) => (
          <DropdownMenuRadioItem key={option.value} value={option.value}>
            {option.label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </TaskListMenu>
  );
}
