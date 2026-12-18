import { GettingStartedGuide } from "@/components/getting-started-guide";
import { PageTitle } from "@/components/layout/page-header";
import { TaskList } from "@/components/task/task-list";
import { useSettings } from "@/lib/settings";
import { TASKS_PAGE } from "@/lib/tasks-page";

export function TasksPage() {
  const isGuideHidden = useSettings()?.isGettingStartedGuideHidden;

  return (
    <TaskList
      view="tasks"
      filters={{ archived: false }}
      title={<PageTitle title={TASKS_PAGE.title} icon={TASKS_PAGE.icon} />}
      guide={isGuideHidden === false ? <GettingStartedGuide /> : undefined}
    />
  );
}
