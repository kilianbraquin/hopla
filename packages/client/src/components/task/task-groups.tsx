import { cn } from "cn";
import type { ReactNode } from "react";
import { SectionHeader } from "@/components/section-header";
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

function ProjectHeader({ project }: { project: Project | null }) {
  return (
    <SectionHeader to={project === null ? undefined : `/projects/${project.id}`}>
      <TaskProjectLabel project={project} />
    </SectionHeader>
  );
}

export function groupTasksByProject(tasks: TaskSummary[], projects: Project[]): TaskGroup[] {
  // The tasks without a project have a header once there is a project to tell them from.
  const hasProjects = projects.length > 0;
  return [null, ...projects]
    .map((project) => ({
      key: getProjectValue(project?.id ?? null),
      header: hasProjects ? <ProjectHeader project={project} /> : null,
      tasks: tasks.filter((task) => task.project?.id === project?.id),
    }))
    .filter((group) => group.tasks.length > 0);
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
  areSubtasksGrouped,
  renderRowEnd,
  className,
}: {
  taskGroups: TaskGroup[];
  areSubtasksGrouped?: boolean;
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
          <TaskRows
            tasks={tasks}
            listedTaskIds={listedTaskIds}
            areSubtasksGrouped={areSubtasksGrouped}
            renderRowEnd={renderRowEnd}
          />
        </section>
      ))}
    </div>
  );
}
