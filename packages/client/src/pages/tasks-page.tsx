import { TaskSuggestionsBanner } from "@/components/inbox/inbox-task-suggestions-banner";
import { TaskSuggestionsDialog } from "@/components/inbox/inbox-task-suggestions-dialog";
import { PageTitle } from "@/components/layout/page-header";
import { TaskList } from "@/components/task/task-list";
import { TASKS_PAGE } from "@/lib/tasks-page";

export function TasksPage() {
  return (
    <>
      <TaskList
        view="tasks"
        filters={{ archived: false }}
        title={<PageTitle title={TASKS_PAGE.title} icon={TASKS_PAGE.icon} />}
        banner={<TaskSuggestionsBanner />}
      />
      <TaskSuggestionsDialog />
    </>
  );
}
