import type { ReactNode } from "react";
import { findGithubPullRequestIntegrationLink } from "@/components/github-pull-request-integration-link";
import { findJiraIssueIntegrationLink } from "@/components/jira-issue-integration-link";
import type { LinkEvent } from "@/lib/api";
import {
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";

export type IntegrationLink = {
  url: string;
  renderRow: () => ReactNode;
  // Missing when the integration reads no activity.
  renderActivity?: (events: LinkEvent[]) => ReactNode;
  renderTaskSuggestionDetails: () => ReactNode;
};

const INTEGRATION_LINK_FINDERS: Record<
  SynchronizedIntegrationId,
  (url: string) => IntegrationLink | null
> = {
  jira: findJiraIssueIntegrationLink,
  github: findGithubPullRequestIntegrationLink,
};

export function useLinksOfEnabledIntegrations(urls: string[]): IntegrationLink[] {
  return useEnabledSynchronizedIntegrationIds().flatMap((id) =>
    urls.map(INTEGRATION_LINK_FINDERS[id]).filter((integrationLink) => integrationLink !== null),
  );
}
