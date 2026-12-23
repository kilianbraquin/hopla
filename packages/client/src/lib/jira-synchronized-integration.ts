import { JIRA_STATUS_CATEGORY_CLASS_NAMES, JIRA_STATUS_CATEGORY_ICONS } from "@/lib/jira-issues";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const JIRA_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"jira"> = {
  describeStatus: ({ name, category }) => ({
    label: name,
    className: JIRA_STATUS_CATEGORY_CLASS_NAMES[category],
    Icon: JIRA_STATUS_CATEGORY_ICONS[category],
  }),
  labelStatusSignalInSentence: ({ name }) => m.signal_jira_status_in_sentence({ status: name }),
  commentsSignalLabel: m.signal_jira_comment(),
  commentsSignalLabelInSentence: m.signal_jira_comment_in_sentence(),
  taskSuggestionsTitle: m.inbox_assigned_issues(),
  taskSuggestionsDescription: m.inbox_assigned_issues_in_sentence(),
};
