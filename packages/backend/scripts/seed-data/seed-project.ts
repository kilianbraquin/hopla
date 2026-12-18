import type { ProjectColor, TaskStatus } from "../../src/database/schema.ts";

type SeedSubtask = { title: string; checked: boolean };

export type SeedTask = {
  title: string;
  description?: string;
  jiraKey?: string;
  status: TaskStatus;
  subtasks?: SeedSubtask[];
  links?: string[];
  tags?: string[];
  createdDaysAgo: number;
  updatedDaysAgo?: number;
};

export type SeedProject = {
  name: string;
  description?: string;
  color: ProjectColor;
  tasks: SeedTask[];
};

export function checked(title: string): SeedSubtask {
  return { title, checked: true };
}

export function unchecked(title: string): SeedSubtask {
  return { title, checked: false };
}
