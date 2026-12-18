import type { Settings } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

export type TaskDisplayView = keyof Settings["taskDisplays"];
export type TaskListView = TaskDisplayView | "archive";
export type TaskSorting = Settings["taskDisplays"][TaskDisplayView]["sorting"];

export const TASK_SORTING_OPTIONS: { value: TaskSorting; label: string }[] = [
  { value: "status", label: m.label_status() },
  { value: "modificationDate", label: m.task_sorting_modification_date() },
  { value: "creationDate", label: m.task_sorting_creation_date() },
  { value: "title", label: m.task_sorting_title() },
];

export function parseTaskSorting(value: string): TaskSorting {
  const option = TASK_SORTING_OPTIONS.find((sortingOption) => sortingOption.value === value);
  if (option === undefined) {
    throw new Error(`Unknown task sorting: ${value}`);
  }
  return option.value;
}
