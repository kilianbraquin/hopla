import { JIRA_STATUS_CATEGORY_CLASS_NAMES } from "@/lib/jira-issues";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const JIRA_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"jira"> = {
  describeStatus: ({ name, category }) => ({
    label: name,
    className: JIRA_STATUS_CATEGORY_CLASS_NAMES[category],
  }),
  labelStatusSignalInSentence: ({ name }) => m.signal_jira_status_in_sentence({ status: name }),
  commentsSignalLabelInSentence: m.signal_jira_comment_in_sentence(),
  taskSuggestionsTitle: m.inbox_assigned_issues(),
  taskSuggestionsDescription: m.inbox_assigned_issues_in_sentence(),
  getCreatedTaskTitle: ({ title }) => title,
};
