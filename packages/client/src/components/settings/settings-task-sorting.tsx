import type { ReactNode } from "react";
import {
  SettingsRow,
  SettingsSection,
  SettingsSurface,
} from "@/components/settings/settings-surface";
import { TagIcon } from "@/components/tag-icon";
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
    <SettingsSection title={m.settings_sorting()} description={m.settings_sorting_description()}>
      <SettingsSurface>
        {TASK_DISPLAY_VIEWS.map(({ view, label, icon }) => (
          <SettingsRow key={view} icon={icon} label={label}>
            <ViewSortingSelect view={view} label={label} taskDisplays={taskDisplays} />
          </SettingsRow>
        ))}
      </SettingsSurface>
    </SettingsSection>
  );
}
