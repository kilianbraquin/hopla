import type { SeedTask } from "./seed-project.ts";

export const tasksWithoutProject: SeedTask[] = [
  {
    title: "Compare Meilisearch and Algolia for the product search",
    tags: ["scoping"],
    status: "BACKLOG",
    links: ["https://www.meilisearch.com/docs", "https://github.com/meilisearch/meilisearch"],
    createdDaysAgo: 6,
  },
  {
    title: "Request a test account for each membership plan",
    status: "IN_PROGRESS",
    createdDaysAgo: 4,
    updatedDaysAgo: 1,
  },
  {
    title: "Prepare the talk on offline-first desktop applications",
    status: "IN_PROGRESS",
    createdDaysAgo: 10,
    updatedDaysAgo: 9,
  },
];
