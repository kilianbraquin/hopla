import { cn } from "cn";
import { LabelledIcon } from "@/components/labelled-icon";
import NoProjectSvg from "@/icons/project-none.svg?react";
import ProjectSvg from "@/icons/project.svg?react";
import type { ProjectColor, TaskSummary } from "@/lib/api";
import { m } from "@/paraglide/messages.js";

// Every hue of Tailwind but red, which is the color of what is destructive.
// The colors are important, down to the paths, so that they survive the highlight color a menu gives to the content of its items.
const PROJECT_COLOR_CLASS_NAMES: Record<ProjectColor, string> = {
  teal: "text-teal-400!",
  sky: "text-sky-400!",
  amber: "text-amber-400!",
  fuchsia: "text-fuchsia-400!",
  emerald: "text-emerald-400!",
  rose: "text-rose-400!",
  lime: "text-lime-400!",
  indigo: "text-indigo-400!",
  violet: "text-violet-400!",
  orange: "text-orange-400!",
  yellow: "text-yellow-400!",
  green: "text-green-400!",
  cyan: "text-cyan-400!",
  blue: "text-blue-400!",
  purple: "text-purple-400!",
  pink: "text-pink-400!",
};

export function ProjectIcon({ project }: { project: { color: ProjectColor } | null }) {
  if (project === null) {
    return <NoProjectSvg aria-hidden />;
  }
  return (
    <ProjectSvg
      aria-hidden
      className={cn(PROJECT_COLOR_CLASS_NAMES[project.color], "*:text-inherit!")}
    />
  );
}

export function LabelledProjectIcon({ project }: Pick<TaskSummary, "project">) {
  return (
    <LabelledIcon label={project?.name ?? m.no_project()}>
      <ProjectIcon project={project} />
    </LabelledIcon>
  );
}
