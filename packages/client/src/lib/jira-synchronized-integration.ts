import { JIRA_STATUS_CATEGORY_CLASS_NAMES } from "@/lib/jira-issues";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const JIRA_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"jira"> = {
  describeStatus: ({ name, category }) => ({
    label: name,
    className: JIRA_STATUS_CATEGORY_CLASS_NAMES[category],
  }),
  taskSuggestionKinds: [{ kind: "assignedIssues", label: m.inbox_assigned_issues() }],
  taskSuggestionsTitle: m.inbox_assigned_issues(),
  getCreatedTaskTitle: ({ title }) => title,
};
