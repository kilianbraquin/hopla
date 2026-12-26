import { cn } from "cn";
import { Fragment, type ReactNode } from "react";
import { Link } from "react-router";
import { ProjectIcon } from "@/components/project-icon";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import type { Project, TaskSummary } from "@/lib/api";
import { formatDay } from "@/lib/format";

// A group without a header shows its rows alone. It holds at least one task.
export type TaskGroup = { key: string; header: ReactNode; tasks: TaskSummary[] };

export function groupWithoutHeader(tasks: TaskSummary[]): TaskGroup {
  return { key: "without-header", header: null, tasks };
}

function ProjectHeader({ project }: { project: Project }) {
  return (
    <h2 className="mb-2 border-b pb-2.5">
      <Link
        to={`/projects/${project.id}`}
        className="flex items-center gap-2 rounded-sm text-lg leading-6 font-semibold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-5 [&>svg]:shrink-0"
      >
        <ProjectIcon project={project} />
        <span className="min-w-0 truncate">{project.name}</span>
      </Link>
    </h2>
  );
}

export function groupTasksByProject(tasks: TaskSummary[], projects: Project[]): TaskGroup[] {
  const groups: TaskGroup[] = [
    groupWithoutHeader(tasks.filter((task) => task.project === null)),
    ...projects.map((project) => ({
      key: String(project.id),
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
  return (
    <div
      className={cn("flex flex-col gap-10", className)}
      style={taskReferencePillWidthStyle(taskGroups.flatMap((taskGroup) => taskGroup.tasks))}
    >
      {taskGroups.map(({ key, header, tasks }) => {
        const rows = <TaskRows tasks={tasks} renderRowEnd={renderRowEnd} />;
        return header === null ? (
          <Fragment key={key}>{rows}</Fragment>
        ) : (
          <section key={key}>
            {header}
            {rows}
          </section>
        );
      })}
    </div>
  );
}
