import type { ReactNode } from "react";
import { TagIcon } from "@/components/tag-icon";
import { Item, ItemContent, ItemDescription, ItemFooter, ItemTitle } from "@/components/ui/item";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import ProjectSvg from "@/icons/project.svg?react";
import type { Settings } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { parseTaskSorting, TASK_SORTING_OPTIONS, type TaskDisplayView } from "@/lib/task-display";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { m } from "@/paraglide/messages.js";

const TASK_DISPLAY_VIEWS: { view: TaskDisplayView; label: string; icon: ReactNode }[] = [
  { view: "tasks", label: TASKS_PAGE.title, icon: TASKS_PAGE.icon },
  { view: "project", label: m.label_projects(), icon: <ProjectSvg aria-hidden /> },
  { view: "tag", label: m.label_tags(), icon: <TagIcon /> },
];

function ViewSortingSelect({
  view,
  label,
  taskDisplays,
}: {
  view: TaskDisplayView;
  label: string;
  taskDisplays: Settings["taskDisplays"];
}) {
  const updateSettings = useUpdateSettings();

  return (
    <Select
      value={taskDisplays[view].sorting}
      onValueChange={(selectedValue) =>
        updateSettings.mutate({
          taskDisplays: {
            ...taskDisplays,
            [view]: { ...taskDisplays[view], sorting: parseTaskSorting(selectedValue) },
          },
        })
      }
    >
      {/* One width, the one of the longest sorting, so that the selects line up whatever they hold. */}
      <SelectTrigger size="sm" className="w-42" aria-label={label}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        <SelectGroup>
          {TASK_SORTING_OPTIONS.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}

export function TaskSortingSetting() {
  const taskDisplays = useSettings()?.taskDisplays;

  if (taskDisplays === undefined) {
    return null;
  }

  return (
    <Item variant="outline">
      <ItemContent>
        <ItemTitle>{m.settings_sorting()}</ItemTitle>
        <ItemDescription>{m.settings_sorting_description()}</ItemDescription>
      </ItemContent>
      <ItemFooter
        role="group"
        aria-label={m.settings_sorting()}
        className="flex-col items-stretch gap-2 border-t pt-3.5"
      >
        {TASK_DISPLAY_VIEWS.map(({ view, label, icon }) => (
          <div key={view} className="flex items-center gap-3">
            <span className="text-muted-foreground [&>svg]:size-4">{icon}</span>
            <span className="min-w-0 flex-1">{label}</span>
            <ViewSortingSelect view={view} label={label} taskDisplays={taskDisplays} />
          </div>
        ))}
      </ItemFooter>
    </Item>
  );
}
