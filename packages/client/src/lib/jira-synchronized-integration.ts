import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const JIRA_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"jira"> = {
  taskSuggestionKinds: [{ kind: "assignedIssues", label: m.inbox_assigned_issues() }],
  taskSuggestionsTitle: m.inbox_assigned_issues(),
  getCreatedTaskTitle: ({ title }) => title,
};
