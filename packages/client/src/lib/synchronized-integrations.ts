import type { ComponentType, SVGProps } from "react";
import { GITHUB_SYNCHRONIZED_INTEGRATION } from "@/lib/github-synchronized-integration";
import { JIRA_SYNCHRONIZED_INTEGRATION } from "@/lib/jira-synchronized-integration";
import type { LinkStatus } from "@/lib/link-statuses";
import { useSettings } from "@/lib/settings";

// In the order the inbox and the links of a task show them.
export const SYNCHRONIZED_INTEGRATION_IDS = ["jira", "github"] as const;

export type SynchronizedIntegrationId = (typeof SYNCHRONIZED_INTEGRATION_IDS)[number];

export type LinkStatusOf<Id extends SynchronizedIntegrationId> = {
  [Service in SynchronizedIntegrationId]: Extract<LinkStatus, { service: Service }>;
}[Id];

export type LinkStatusDescription = {
  label: string;
  className: string;
  tintClassName: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export type SignalDescription = {
  label: string;
  className?: string;
  Icon: ComponentType<SVGProps<SVGSVGElement>>;
};

export type SynchronizedIntegration<Id extends SynchronizedIntegrationId> = {
  describeStatus: (status: LinkStatusOf<Id>) => LinkStatusDescription;
  describeStatusSignal: (status: LinkStatusOf<Id>) => SignalDescription;
  commentsSignalLabel: string;
  taskSuggestionsTitle: string;
  taskSuggestionsDescription: string;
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
