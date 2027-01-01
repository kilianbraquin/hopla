import type { ProjectColor, TaskStatus } from "../../src/database/schema.ts";

export type SeedTask = {
  title: string;
  description?: string;
  jiraKey?: string;
  status: TaskStatus;
  waitingForDateInDays?: number;
  waitingForTaskTitles?: string[];
  links?: string[];
  tags?: string[];
  parentTaskTitle?: string;
  createdDaysAgo: number;
  updatedDaysAgo?: number;
};

export type SeedProject = {
  name: string;
  description?: string;
  color: ProjectColor;
  tasks: SeedTask[];
};
