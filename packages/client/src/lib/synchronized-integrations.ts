import type { Settings, TaskSuggestion } from "@/lib/api";
import { GITHUB_SYNCHRONIZED_INTEGRATION } from "@/lib/github-synchronized-integration";
import { JIRA_SYNCHRONIZED_INTEGRATION } from "@/lib/jira-synchronized-integration";
import type { SvgIcon } from "@/lib/link-services";
import type { LinkStatus } from "@/lib/link-statuses";
import { useSettings } from "@/lib/settings";

// In the order the task suggestions and the links of a task show them.
export const SYNCHRONIZED_INTEGRATION_IDS = ["jira", "github"] as const;

export type SynchronizedIntegrationId = (typeof SYNCHRONIZED_INTEGRATION_IDS)[number];

export type LinkStatusOf<Id extends SynchronizedIntegrationId> = {
  [Service in SynchronizedIntegrationId]: Extract<LinkStatus, { service: Service }>;
}[Id];

export type LinkStatusDescription = {
  label: string;
  className: string;
  IconReplacingLogo?: SvgIcon;
};

export type SynchronizedIntegration<Id extends SynchronizedIntegrationId> = {
  describeStatus: (status: LinkStatusOf<Id>) => LinkStatusDescription;
  labelStatusSignalInSentence: (status: LinkStatusOf<Id>) => string;
  signalKinds: Settings["enabledSignalKinds"][Id];
  commentsSignalLabelInSentence: string;
  taskSuggestionKinds: {
    kind: Settings["enabledTaskSuggestionKinds"][Id][number];
    label: string;
  }[];
  taskSuggestionsTitle: string;
  getCreatedTaskTitle: (suggestion: TaskSuggestion) => string;
};

export const SYNCHRONIZED_INTEGRATIONS: {
  [Id in SynchronizedIntegrationId]: SynchronizedIntegration<Id>;
} = {
  jira: JIRA_SYNCHRONIZED_INTEGRATION,
  github: GITHUB_SYNCHRONIZED_INTEGRATION,
};

export function useEnabledSynchronizedIntegrationIds(): SynchronizedIntegrationId[] {
  const enabledIntegrations = useSettings()?.enabledIntegrations ?? [];
  return SYNCHRONIZED_INTEGRATION_IDS.filter((id) => enabledIntegrations.includes(id));
}
