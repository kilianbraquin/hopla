import { IconSubtask } from "@tabler/icons-react";
import { cn } from "cn";
import { SettingsSection, SettingsSurface } from "@/components/settings/settings-surface";
import { TaskStatusLabel } from "@/components/task/task-status-controls";
import { TreeBranch, TreeTrunk } from "@/components/tree-lines";
import { Switch } from "@/components/ui/switch";
import type { Settings } from "@/lib/api";
import { useSettings, useUpdateSettings } from "@/lib/settings";
import { ACTIVE_STATUSES, STATUS_LABELS } from "@/lib/task-statuses";
import { toggleValue } from "@/lib/toggle-value";
import { m } from "@/paraglide/messages.js";

const ACTIVE_STATUSES_IN_STATUS_SORTING_ORDER = ACTIVE_STATUSES.toReversed();

const ROW_CLASS_NAME = "relative flex min-h-8 items-center gap-2";

function SubtaskStatusRow({
  status,
  isListed,
  isLast,
  onToggle,
}: {
  status: Settings["listedSubtaskStatuses"][number];
  isListed: boolean;
  isLast: boolean;
  onToggle: () => void;
}) {
  return (
    <label className={cn(ROW_CLASS_NAME, "pl-8")}>
      <TreeBranch isLast={isLast} />
      <span
        className={cn(
          "flex min-w-0 flex-1 items-center gap-2 transition-opacity",
          !isListed && "opacity-50",
        )}
      >
        <TaskStatusLabel status={status} />
      </span>
      <Switch aria-label={STATUS_LABELS[status]} checked={isListed} onCheckedChange={onToggle} />
    </label>
  );
}

export function ListedSubtasksSetting() {
  const listedSubtaskStatuses = useSettings()?.listedSubtaskStatuses;
  const updateSettings = useUpdateSettings();

  if (listedSubtaskStatuses === undefined) {
    return null;
  }

  return (
    <SettingsSection
      title={m.settings_listed_subtasks()}
      description={m.settings_listed_subtasks_description()}
    >
      <SettingsSurface>
        {/* The icon is centered on the lines of the tree, and stays aligned with the ones of the other surfaces. */}
        <div className="py-2 pr-4 pl-3">
          <div className={ROW_CLASS_NAME}>
            <TreeTrunk />
            <span className="flex w-6 justify-center text-muted-foreground">
              <IconSubtask className="size-4" aria-hidden />
            </span>
            {m.label_parent_task()}
          </div>
          {ACTIVE_STATUSES_IN_STATUS_SORTING_ORDER.map((status) => (
            <SubtaskStatusRow
              key={status}
              status={status}
              isListed={listedSubtaskStatuses.includes(status)}
              isLast={status === ACTIVE_STATUSES_IN_STATUS_SORTING_ORDER.at(-1)}
              onToggle={() =>
                updateSettings.mutate({
                  listedSubtaskStatuses: toggleValue(listedSubtaskStatuses, status),
                })
              }
            />
          ))}
        </div>
      </SettingsSurface>
    </SettingsSection>
  );
}
