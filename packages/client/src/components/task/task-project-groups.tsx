import type { ReactNode } from "react";
import { Link } from "react-router";
import { ProjectIcon } from "@/components/project-icon";
import { taskReferencePillWidthStyle } from "@/components/task/task-reference-pill";
import { TaskRows } from "@/components/task/task-rows";
import type { Project, TaskSummary } from "@/lib/api";

// A group without a header project shows its rows alone. It holds at least one task.
export type TaskGroup = { headerProject: Project | null; tasks: TaskSummary[] };

export function groupTasksByProject(tasks: TaskSummary[], projects: Project[]): TaskGroup[] {
  const groups: TaskGroup[] = [
    { headerProject: null, tasks: tasks.filter((task) => task.project === null) },
    ...projects.map((project) => ({
      headerProject: project,
      tasks: tasks.filter((task) => task.project?.id === project.id),
    })),
  ];
  return groups.filter((group) => group.tasks.length > 0);
}

function TaskGroupRows({
  taskGroup,
  renderLineUnderTitle,
}: {
  taskGroup: TaskGroup;
  renderLineUnderTitle?: (task: TaskSummary) => ReactNode;
}) {
  const rows = <TaskRows tasks={taskGroup.tasks} renderLineUnderTitle={renderLineUnderTitle} />;
  if (taskGroup.headerProject === null) {
    return rows;
  }
  return (
    <section>
      <h2 className="mb-2 border-b pb-2.5">
        <Link
          to={`/projects/${taskGroup.headerProject.id}`}
          className="flex items-center gap-2 rounded-sm text-lg leading-6 font-semibold outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-5 [&>svg]:shrink-0"
        >
          <ProjectIcon project={taskGroup.headerProject} />
          <span className="min-w-0 truncate">{taskGroup.headerProject.name}</span>
        </Link>
      </h2>
      {rows}
    </section>
  );
}

export function TaskProjectGroups({
  taskGroups,
  renderLineUnderTitle,
}: {
  taskGroups: TaskGroup[];
  renderLineUnderTitle?: (task: TaskSummary) => ReactNode;
}) {
  return (
    <div
      className="flex flex-col gap-10"
      style={taskReferencePillWidthStyle(taskGroups.flatMap((taskGroup) => taskGroup.tasks))}
    >
      {taskGroups.map((taskGroup) => (
        <TaskGroupRows
          key={taskGroup.headerProject === null ? "without-header" : taskGroup.headerProject.id}
          taskGroup={taskGroup}
          renderLineUnderTitle={renderLineUnderTitle}
        />
      ))}
    </div>
  );
}
