import type { LinkChecks, LinkComments, LinkStatus } from "../../src/actions/link-observations.ts";

export type SeedLinkStatusChange = {
  url: string;
  seenStatus: LinkStatus;
  status: LinkStatus;
  changedHoursAgo: number;
};

export const linkStatusChanges: SeedLinkStatusChange[] = [
  {
    url: "https://github.com/hopla-demo/back-office/pull/314",
    seenStatus: { service: "github", status: "reviewNeeded" },
    status: { service: "github", status: "approved" },
    changedHoursAgo: 0.2,
  },
  {
    url: "https://github.com/hopla-demo/storefront/pull/2197",
    seenStatus: { service: "github", status: "reviewNeeded" },
    status: { service: "github", status: "changesRequested" },
    changedHoursAgo: 1,
  },
  {
    url: "https://github.com/hopla-demo/storefront/pull/2188",
    seenStatus: { service: "github", status: "approved" },
    status: { service: "github", status: "merged" },
    changedHoursAgo: 2,
  },
  {
    url: "https://hopla-demo.atlassian.net/browse/SHOP-1467",
    seenStatus: { service: "jira", name: "In Review", category: "indeterminate" },
    status: { service: "jira", name: "Done", category: "done" },
    changedHoursAgo: 2,
  },
  {
    url: "https://hopla-demo.atlassian.net/browse/SHOP-1461",
    seenStatus: { service: "jira", name: "Blocked", category: "indeterminate" },
    status: { service: "jira", name: "Ready for dev", category: "new" },
    changedHoursAgo: 3,
  },
  {
    url: "https://hopla-demo.atlassian.net/browse/MOB-747",
    seenStatus: { service: "jira", name: "To Do", category: "new" },
    status: { service: "jira", name: "In Progress", category: "indeterminate" },
    changedHoursAgo: 26,
  },
];

export type SeedLinkCommentsChange = {
  url: string;
  service: LinkComments["service"];
  // Null when the user had seen no unanswered comment.
  seenCommentHoursAgo: number | null;
  commentHoursAgo: number;
};

export const linkCommentsChanges: SeedLinkCommentsChange[] = [
  {
    url: "https://github.com/hopla-demo/back-office/pull/314",
    service: "github",
    seenCommentHoursAgo: null,
    commentHoursAgo: 0.3,
  },
  {
    url: "https://github.com/hopla-demo/mobile-app/pull/857",
    service: "github",
    seenCommentHoursAgo: 30,
    commentHoursAgo: 0.5,
  },
  {
    url: "https://hopla-demo.atlassian.net/browse/SHOP-1472",
    service: "jira",
    seenCommentHoursAgo: null,
    commentHoursAgo: 4,
  },
  {
    url: "https://hopla-demo.atlassian.net/browse/MOB-752",
    service: "jira",
    seenCommentHoursAgo: 72,
    commentHoursAgo: 50,
  },
];

export type SeedLinkChecksChange = {
  url: string;
  seenChecks: LinkChecks;
  checks: LinkChecks;
  changedHoursAgo: number;
};

export const linkChecksChanges: SeedLinkChecksChange[] = [
  {
    url: "https://github.com/hopla-demo/storefront/pull/2197",
    seenChecks: { service: "github", state: "passing" },
    checks: { service: "github", state: "failing" },
    changedHoursAgo: 0.8,
  },
  {
    url: "https://github.com/hopla-demo/mobile-app/pull/857",
    seenChecks: { service: "github", state: "failing" },
    checks: { service: "github", state: "passing" },
    changedHoursAgo: 5,
  },
];

export const assignedIssues: { key: string; summary: string }[] = [
  { key: "MOB-753", summary: "Remember the size chosen for each brand" },
  { key: "MKT-340", summary: "Show the price with the taxes of the country of the visitor" },
  { key: "SHOP-1483", summary: "Keep the cart of a customer across devices" },
];

export const reviewRequestedPullRequests: { url: string; title: string }[] = [
  {
    url: "https://github.com/hopla-demo/storefront/pull/2214",
    title: "Lazy load the images of the product gallery",
  },
  {
    url: "https://github.com/hopla-demo/back-office/pull/321",
    title: "Export the refunds of a month as CSV",
  },
];
