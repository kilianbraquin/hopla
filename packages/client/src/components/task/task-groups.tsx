import { cn } from "cn";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { TaskProjectLabel } from "@/components/task/task-project-controls";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import type { Project, TaskSummary } from "@/lib/api";
import { formatDay } from "@/lib/format";
import { getProjectValue } from "@/lib/projects";

// A group without a header shows its rows alone. It holds at least one task.
export type TaskGroup = { key: string; header: ReactNode; tasks: TaskSummary[] };

export function groupWithoutHeader(tasks: TaskSummary[]): TaskGroup {
  return { key: "without-header", header: null, tasks };
}

const PROJECT_HEADER_LABEL_CLASS_NAME =
  "flex items-center gap-2 text-lg leading-6 font-semibold [&>svg]:size-5 [&>svg]:shrink-0";

function ProjectHeader({ project }: { project: Project | null }) {
  return (
    <h2 className="mb-2 border-b pb-2.5">
      {project === null ? (
        <span className={PROJECT_HEADER_LABEL_CLASS_NAME}>
          <TaskProjectLabel project={null} />
        </span>
      ) : (
        <Link
          to={`/projects/${project.id}`}
          className={cn(
            PROJECT_HEADER_LABEL_CLASS_NAME,
            "rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50",
          )}
        >
          <TaskProjectLabel project={project} />
        </Link>
      )}
    </h2>
  );
}

function groupTasksWithoutProject(tasks: TaskSummary[], projects: Project[]): TaskGroup {
  const tasksWithoutProject = tasks.filter((task) => task.project === null);
  // The header is shown once there is a project to tell these tasks from.
  if (projects.length === 0) {
    return groupWithoutHeader(tasksWithoutProject);
  }
  return {
    key: getProjectValue(null),
    header: <ProjectHeader project={null} />,
    tasks: tasksWithoutProject,
  };
}

export function groupTasksByProject(tasks: TaskSummary[], projects: Project[]): TaskGroup[] {
  const groups: TaskGroup[] = [
    groupTasksWithoutProject(tasks, projects),
    ...projects.map((project) => ({
      key: getProjectValue(project.id),
      header: <ProjectHeader project={project} />,
      tasks: tasks.filter((task) => task.project?.id === project.id),
    })),
  ];
  return groups.filter((group) => group.tasks.length > 0);
}

function formatArchivingDay({ id, archivedAt }: TaskSummary): string {
  if (archivedAt === null) {
    throw new Error(`Task ${id} has no archiving date`);
  }
  return formatDay(archivedAt);
}

export function groupTasksByArchivingDay(tasks: TaskSummary[]): TaskGroup[] {
  return [...Map.groupBy(tasks, formatArchivingDay)].map(([day, tasksOfDay]) => ({
    key: day,
    header: <h2 className="mb-2 border-b pb-2 text-base leading-6 font-semibold">{day}</h2>,
    tasks: tasksOfDay,
  }));
}

export function TaskGroups({
  taskGroups,
  renderRowEnd,
  className,
}: {
  taskGroups: TaskGroup[];
  renderRowEnd?: (task: TaskSummary) => ReactNode;
  className?: string;
}) {
  const listedTasks = taskGroups.flatMap((taskGroup) => taskGroup.tasks);
  const listedTaskIds = new Set(listedTasks.map((task) => task.id));

  return (
    <div
      className={cn("flex flex-col gap-10", className)}
      style={taskReferencePillWidthStyle(listedTasks)}
    >
      {taskGroups.map(({ key, header, tasks }) => (
        <section key={key}>
          {header}
          <TaskRows tasks={tasks} listedTaskIds={listedTaskIds} renderRowEnd={renderRowEnd} />
        </section>
      ))}
    </div>
  );
}
