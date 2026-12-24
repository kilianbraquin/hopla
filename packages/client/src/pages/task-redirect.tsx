import { useQuery } from "@tanstack/react-query";
import { Navigate, useParams } from "react-router";
import { PageMessage } from "@/components/layout/page";
import { NotFoundError } from "@/lib/api";
import { withSelectedTask } from "@/lib/selected-task";
import { taskQueryOptions } from "@/lib/task-query";
import { TASKS_PAGE } from "@/lib/tasks-page";
import { m } from "@/paraglide/messages.js";

export function TaskRedirect() {
  const { taskId } = useParams();
  if (taskId === undefined) {
    throw new Error("The task route has no task id");
  }
  const { data: task, error } = useQuery(taskQueryOptions(taskId));

  if (error instanceof NotFoundError) {
    return <PageMessage className="text-muted-foreground">{m.task_not_found()}</PageMessage>;
  }
  if (error !== null) {
    return <PageMessage className="text-destructive">{m.task_load_failed()}</PageMessage>;
  }
  if (task === undefined) {
    return null;
  }

  const viewPath =
    task.project === null ? `/${TASKS_PAGE.section}` : `/projects/${task.project.id}`;
  return (
    <Navigate to={`${viewPath}?${withSelectedTask(new URLSearchParams(), task.id)}`} replace />
  );
}
