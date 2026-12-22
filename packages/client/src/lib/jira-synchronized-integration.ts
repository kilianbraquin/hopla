import {
  JIRA_STATUS_CATEGORY_CLASS_NAMES,
  JIRA_STATUS_CATEGORY_ICONS,
  JIRA_STATUS_CATEGORY_TINT_CLASS_NAMES,
} from "@/lib/jira-issues";
import { LINK_SERVICES } from "@/lib/link-services";
import type { SynchronizedIntegration } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

export const JIRA_SYNCHRONIZED_INTEGRATION: SynchronizedIntegration<"jira"> = {
  describeStatus: ({ name, category }) => ({
    label: name,
    className: JIRA_STATUS_CATEGORY_CLASS_NAMES[category],
    tintClassName: JIRA_STATUS_CATEGORY_TINT_CLASS_NAMES[category],
    Icon: JIRA_STATUS_CATEGORY_ICONS[category],
  }),
  // The logo of Jira, not the icon of the category of the status: its circle reads as the
  // status of a task next to the one of its row, and the label already names the status.
  describeStatusSignal: ({ name }) => ({
    label: m.signal_jira_status({ status: name }),
    className: LINK_SERVICES.jira.iconClassName,
    Icon: LINK_SERVICES.jira.Icon,
  }),
  commentsSignalLabel: m.signal_jira_comment(),
  taskSuggestionsTitle: m.inbox_assigned_issues(),
  taskSuggestionsDescription: m.inbox_assigned_issues_in_sentence(),
};
