import type { LinkEventReading } from "../../src/actions/link-events.ts";
import type { ProjectColor, TaskStatus } from "../../src/database/schema.ts";

export type SeedTask = {
  title: string;
  description?: string;
  jiraKey?: string;
  status: TaskStatus;
  waitingForDateInDays?: number;
  waitingForTaskTitles?: string[];
  // What happened on the pull request of a task that waits for the activity of its links, or on its
  // ticket when it has no pull request.
  linkEventsDuringWait?: (Pick<LinkEventReading, "event" | "author"> & {
    occurredHoursAgo: number;
  })[];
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
