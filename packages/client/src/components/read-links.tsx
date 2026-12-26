import type { ReactNode } from "react";
import { findGithubPullRequestReadLink } from "@/components/github-pull-request-read-link";
import { findJiraIssueReadLink } from "@/components/jira-issue-read-link";
import type { ReadLinkProps } from "@/components/task/task-read-link-row";
import {
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";

export type ReadLink = {
  url: string;
  renderRow: (props: Omit<ReadLinkProps, "url">) => ReactNode;
  renderTaskSuggestionDetails: () => ReactNode;
  // Null when the title of the page already tells what there is to do.
  suggestedTaskTitle: string | null;
};

const READ_LINK_FINDERS: Record<SynchronizedIntegrationId, (url: string) => ReadLink | null> = {
  jira: findJiraIssueReadLink,
  github: findGithubPullRequestReadLink,
};

export function useReadLinksOfEnabledIntegrations(
  urls: string[],
): (ReadLink & { integrationId: SynchronizedIntegrationId })[] {
  return useEnabledSynchronizedIntegrationIds().flatMap((id) =>
    urls
      .map(READ_LINK_FINDERS[id])
      .filter((readLink) => readLink !== null)
      .map((readLink) => ({ ...readLink, integrationId: id })),
  );
}
