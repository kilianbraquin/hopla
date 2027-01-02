import type { SeedProject } from "./seed-project.ts";

const PULL_REQUESTS = "https://github.com/hopla-demo/storefront/pull";

export const storefront: SeedProject = {
  name: "Storefront",
  description: "The online shop, for desktop and mobile browsers",
  color: "sky",
  tasks: [
    {
      title: "Make the card payments of the checkout reliable",
      description:
        "One card payment out of twenty fails or is charged twice. Each cause has its own subtask, from the most frequent one.",
      tags: ["payments"],
      status: "IN_PROGRESS",
      links: [
        "https://hopla-demo.atlassian.net/wiki/spaces/SHOP/pages/65904/Card+payments%3A+failures+by+cause",
        "https://hopla-demo.slack.com/archives/C06PAYMENTS/p1794856789000300",
      ],
      createdDaysAgo: 57,
      updatedDaysAgo: 5,
    },
    {
      title: "Set up the continuous integration of the storefront",
      status: "DONE",
      createdDaysAgo: 47,
      updatedDaysAgo: 46,
    },
    {
      title: "Move the storefront to the new design tokens",
      status: "DONE",
      createdDaysAgo: 46,
      updatedDaysAgo: 43,
    },
    {
      title: "Replace the in-house payment form with Stripe Elements",
      tags: ["payments"],
      jiraKey: "SHOP-1398",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2104`, "https://docs.stripe.com/payments/elements"],
      createdDaysAgo: 58,
      updatedDaysAgo: 56,
    },
    {
      title: "Cover the checkout with Playwright",
      tags: ["tests"],
      jiraKey: "SHOP-1402",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2109`],
      createdDaysAgo: 56,
      updatedDaysAgo: 55,
    },
    {
      title: "Confirm the card payments that need 3D Secure",
      description:
        "The checkout no longer fails when the bank asks for a confirmation: it shows the 3D Secure step, then places the order once the payment is confirmed.",
      tags: ["payments"],
      parentTaskTitle: "Make the card payments of the checkout reliable",
      jiraKey: "SHOP-1405",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2113`, "https://docs.stripe.com/payments/3d-secure"],
      createdDaysAgo: 55,
      updatedDaysAgo: 52,
    },
    {
      title: "Keep the cart when a visitor signs in",
      jiraKey: "SHOP-1411",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2120`],
      createdDaysAgo: 52,
      updatedDaysAgo: 49,
    },
    {
      title: "Save the card of a customer for the next orders",
      tags: ["payments"],
      jiraKey: "SHOP-1416",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2124`],
      createdDaysAgo: 49,
      updatedDaysAgo: 48,
    },
    {
      title: "Pay in three installments",
      tags: ["payments"],
      jiraKey: "SHOP-1420",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2131`],
      createdDaysAgo: 47,
      updatedDaysAgo: 46,
    },
    {
      title: "Add the Recently viewed row to the home page",
      jiraKey: "SHOP-1423",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2135`],
      createdDaysAgo: 46,
      updatedDaysAgo: 44,
    },
    {
      title: "Virtualize the product grid of the category pages",
      description:
        "A category page mounted the cards of all its products, up to two thousand. Only the cards near the viewport are rendered.",
      tags: ["performance"],
      jiraKey: "SHOP-1431",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2142`, "https://tanstack.com/virtual/latest"],
      createdDaysAgo: 44,
      updatedDaysAgo: 39,
    },
    {
      title: "Preload the product page when its card is hovered",
      jiraKey: "SHOP-1433",
      status: "CANCELED",
      createdDaysAgo: 43,
      updatedDaysAgo: 40,
    },
    {
      title: "Add empty states to the wishlist and to the search",
      jiraKey: "SHOP-1440",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2150`],
      createdDaysAgo: 38,
      updatedDaysAgo: 36,
    },
    {
      title: "Apply a promo code at the checkout",
      tags: ["payments"],
      jiraKey: "SHOP-1467",
      status: "IN_PROGRESS",
      links: [
        `${PULL_REQUESTS}/2188`,
        "https://www.figma.com/design/q3kT8xLmPzR2/Checkout-Promo-Code",
        "https://docs.stripe.com/payments/checkout/discounts",
      ],
      createdDaysAgo: 12,
      updatedDaysAgo: 1,
    },
    {
      title: "Show the delivery date on the product page",
      description: `The product page tells the date an order placed now arrives, from the stock of the nearest warehouse and the delivery option. After the cut-off time of the warehouse, the date moves to the next day.

### Context

- **Decision:** the backend computes the date, as it already knows the stock of each warehouse, and the page only formats it.
- **Constraint:** the warehouse service gives the cut-off times and keeps them in its cache for an hour.
- **Question:** what a product out of stock in every warehouse shows, for the PO to decide.

### Plan

1. Compute the delivery estimate from the stock and the cut-off time of each warehouse.
2. Show the date under the price, with the cut-off time in a tooltip.
3. Address the review feedback on the pull request.
4. Get the preview approved by the PO, then merge.`,
      jiraKey: "SHOP-1472",
      status: "IN_PROGRESS",
      links: [
        `${PULL_REQUESTS}/2193`,
        "https://hopla-demo.atlassian.net/wiki/spaces/SHOP/pages/65821/Delivery+date%3A+estimate+and+cut-off+times",
        "https://storefront-pr-2193.vercel.app/products/linen-shirt",
      ],
      createdDaysAgo: 9,
      updatedDaysAgo: 1,
    },
    {
      title: "Save several delivery addresses in an account",
      description: "An address has a name, and the checkout offers the last one used first.",
      jiraKey: "SHOP-1474",
      status: "NEXT",
      createdDaysAgo: 9,
    },
    {
      title: "Send an order as a gift",
      description:
        "A gift order can carry a message, and its packing slip shows no price. Depends on the address book (Hopla#SHOP-1474).",
      jiraKey: "SHOP-1475",
      status: "BACKLOG",
      createdDaysAgo: 8,
    },
    {
      title: "Share a wishlist with a link",
      jiraKey: "SHOP-1476",
      status: "BACKLOG",
      createdDaysAgo: 8,
    },
    {
      title: "Fix the double charge when the pay button is clicked twice",
      tags: ["bug", "payments"],
      parentTaskTitle: "Make the card payments of the checkout reliable",
      jiraKey: "SHOP-1452",
      status: "DONE",
      links: [`${PULL_REQUESTS}/2171`],
      createdDaysAgo: 21,
      updatedDaysAgo: 20,
    },
    {
      title: "Limit the quantity of a product per order",
      jiraKey: "SHOP-1461",
      status: "IN_PROGRESS",
      createdDaysAgo: 15,
      updatedDaysAgo: 6,
    },
    {
      title: "Tell the customer why the quantity of a product is limited",
      description:
        "Only worth it once the limits API tells the reason of each limit (Hopla#SHOP-1461).",
      jiraKey: "SHOP-1462",
      status: "BACKLOG",
      createdDaysAgo: 14,
    },
    {
      title: "Choose between a grid and a list for the search results on mobile",
      tags: ["scoping"],
      jiraKey: "SHOP-1465",
      status: "BACKLOG",
      createdDaysAgo: 11,
    },
    {
      title: "Fix the payment that fails after the 3D Secure step on Safari",
      tags: ["bug", "payments"],
      parentTaskTitle: "Make the card payments of the checkout reliable",
      jiraKey: "SHOP-1481",
      status: "WAITING",
      linkEventsDuringWait: [
        {
          event: { kind: "comment" },
          author: { name: "copilot-pull-request-reviewer", isBot: true },
          occurredHoursAgo: 20,
        },
        {
          event: { kind: "review", decision: "changesRequested" },
          author: { name: "Léa Martin", isBot: false },
          occurredHoursAgo: 3,
        },
      ],
      links: [`${PULL_REQUESTS}/2197`],
      createdDaysAgo: 4,
      updatedDaysAgo: 1,
    },
    {
      title: "Let customers pay with several gift cards",
      description:
        "The checkout takes a single gift card for an order. The product team has to tell how many it may take, and in which order they are spent.",
      tags: ["payments"],
      jiraKey: "SHOP-1484",
      status: "WAITING",
      linkEventsDuringWait: [
        {
          event: { kind: "contentChange", changedField: "description" },
          author: { name: "Inès Garnier", isBot: false },
          occurredHoursAgo: 4,
        },
        {
          event: { kind: "comment" },
          author: { name: "Inès Garnier", isBot: false },
          occurredHoursAgo: 3,
        },
        {
          event: { kind: "statusChange", newStatus: "To Do" },
          author: { name: "Inès Garnier", isBot: false },
          occurredHoursAgo: 2,
        },
      ],
      createdDaysAgo: 5,
      updatedDaysAgo: 2,
    },
    {
      title: "Tell the customer why their bank refused a card",
      parentTaskTitle: "Make the card payments of the checkout reliable",
      jiraKey: "SHOP-1482",
      status: "NEXT",
      createdDaysAgo: 4,
    },
    {
      title: "Retry a refused payment without a new order",
      parentTaskTitle: "Make the card payments of the checkout reliable",
      status: "BACKLOG",
      createdDaysAgo: 4,
    },
    {
      title: "Send every payment through a second provider",
      parentTaskTitle: "Make the card payments of the checkout reliable",
      status: "CANCELED",
      createdDaysAgo: 20,
      updatedDaysAgo: 18,
    },
    {
      title: "Keep the filters of the catalog in the URL",
      description:
        "A reload or a shared link has to keep the size and color filters and the sorting.",
      status: "BACKLOG",
      createdDaysAgo: 5,
    },
    {
      title: "Measure the loading time of the product page with Playwright",
      tags: ["tests", "performance"],
      status: "BACKLOG",
      createdDaysAgo: 3,
    },
  ],
};
