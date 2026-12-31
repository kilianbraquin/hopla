import { cn } from "cn";
import NoProjectSvg from "@/icons/project-none.svg?react";
import ProjectSvg from "@/icons/project.svg?react";
import type { ProjectColor } from "@/lib/api";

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

export function ProjectIcon({ project }: { project: { color: ProjectColor } }) {
  return (
    <ProjectSvg
      aria-hidden
      className={cn(PROJECT_COLOR_CLASS_NAMES[project.color], "*:text-inherit!")}
    />
  );
}

export function NoProjectIcon({ className }: { className?: string }) {
  return <NoProjectSvg aria-hidden className={className} />;
}
