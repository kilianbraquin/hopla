import type { TaskStatus } from "../../src/database/schema.ts";
import { JIRA_TICKETS_URL } from "./jira-site.ts";

type SeedCollectedTask = {
  title: string;
  status: TaskStatus;
  description?: string;
  projectName?: string;
  links?: string[];
};

export type SeedTaskChange = {
  taskTitle: string;
  status?: TaskStatus;
  addedLinks?: string[];
};

export type SeedRecentSession = {
  startedHoursAgo: number;
  collectedTasks?: SeedCollectedTask[];
  taskChanges?: SeedTaskChange[];
  registeredTaskTitles?: string[];
};

const SLACK_MESSAGES_URL = "https://hopla-demo.slack.com/archives";

export const recentSessions: SeedRecentSession[] = [
  {
    startedHoursAgo: 24 + 2,
    collectedTasks: [
      {
        title: "Answer the PO about the phones that get the wallets first",
        status: "NEXT",
        description:
          "The PO asks on Slack whether the phones that run iOS 16 are part of the first version of the Apple Pay support.",
        projectName: "Mobile app",
        links: [`${SLACK_MESSAGES_URL}/C06MOBILEAPP/p1794812345000100`],
      },
    ],
  },
  {
    startedHoursAgo: 19,
    taskChanges: [
      {
        taskTitle: "Prepare the orders without a connection",
        addedLinks: [`${SLACK_MESSAGES_URL}/C06BACKOFFICE/p1794856789000200`],
      },
      {
        taskTitle: "A/B test the hero of the home page",
        status: "DONE",
      },
      {
        taskTitle: "Request a test account for each membership plan",
        addedLinks: [`${JIRA_TICKETS_URL}/IT-482`],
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
        status: "NEXT",
        description: "A review is requested from me on GitHub.",
        projectName: "Storefront",
        links: ["https://github.com/hopla-demo/storefront/pull/2201"],
      },
      {
        title: "Fix the plans that do not show on Safari 17",
        status: "NEXT",
        description:
          "The ticket is assigned to me in Jira: the pricing page lists no plan on Safari 17.",
        projectName: "Marketing site",
        links: [`${JIRA_TICKETS_URL}/MKT-339`],
      },
      {
        title: "Prepare the Friday demo",
        status: "NEXT",
        description:
          "Requested by email: fifteen minutes on the offline mode of the back office, in front of the product team.",
      },
    ],
  },
];
