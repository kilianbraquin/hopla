import type { TaskStatus } from "../../src/database/schema.ts";

type SeedCollectedTask = {
  title: string;
  description?: string;
  projectName?: string;
  subtasks?: string[];
  links?: string[];
};

export type SeedTaskChange = {
  taskTitle: string;
  status?: TaskStatus;
  checkedSubtasks?: string[];
  addedSubtasks?: string[];
  removedSubtasks?: string[];
  addedLinks?: string[];
};

export type SeedRecentSession = {
  startedHoursAgo: number;
  collectedTasks?: SeedCollectedTask[];
  taskChanges?: SeedTaskChange[];
  registeredTaskTitles?: string[];
};

const JIRA_TICKETS = "https://hopla-demo.atlassian.net/browse";
const SLACK_MESSAGES = "https://hopla-demo.slack.com/archives";

export const recentSessions: SeedRecentSession[] = [
  {
    startedHoursAgo: 8 * 24 + 3,
    taskChanges: [
      {
        taskTitle: "Prepare the talk on offline-first desktop applications",
        addedSubtasks: ["Publish the slides in the wiki"],
      },
    ],
  },
  {
    startedHoursAgo: 24 + 2,
    collectedTasks: [
      {
        title: "Answer the PO about the phones that get the wallets first",
        description:
          "The PO asks on Slack whether the phones that run iOS 16 are part of the first version of the Apple Pay support.",
        projectName: "Mobile app",
        links: [`${SLACK_MESSAGES}/C06MOBILEAPP/p1794812345000100`],
      },
    ],
  },
  {
    startedHoursAgo: 19,
    taskChanges: [
      {
        taskTitle: "Prepare the orders without a connection",
        status: "WAITING",
        checkedSubtasks: ["Implement the synchronization queue"],
      },
      {
        taskTitle: "Show the delivery date on the product page",
        checkedSubtasks: ["Implement the delivery estimate"],
        addedSubtasks: ["Address the review feedback"],
        removedSubtasks: ["Get the preview approved by the PO"],
      },
      {
        taskTitle: "A/B test the hero of the home page",
        status: "DONE",
        checkedSubtasks: ["Get the variants approved by the marketing team", "Merge the PR"],
      },
      {
        taskTitle: "Request a test account for each membership plan",
        addedLinks: [`${JIRA_TICKETS}/IT-482`],
      },
    ],
  },
  {
    startedHoursAgo: 5,
    registeredTaskTitles: [
      "Prepare the orders without a connection",
      "Show the delivery date on the product page",
    ],
  },
  {
    startedHoursAgo: 2,
    collectedTasks: [
      {
        title: "Review the PR of the size guide",
        description: "A review is requested from me on GitHub.",
        projectName: "Storefront",
        links: ["https://github.com/hopla-demo/storefront/pull/2201"],
      },
      {
        title: "Fix the plans that do not show on Safari 17",
        description:
          "The ticket is assigned to me in Jira: the pricing page lists no plan on Safari 17.",
        projectName: "Marketing site",
        subtasks: ["Reproduce the problem", "Fix the display", "Open the PR"],
        links: [`${JIRA_TICKETS}/MKT-339`],
      },
      {
        title: "Prepare the Friday demo",
        description:
          "Requested by email: fifteen minutes on the offline mode of the back office, in front of the product team.",
      },
    ],
  },
];
