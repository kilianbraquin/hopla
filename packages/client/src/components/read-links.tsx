import type { ReactNode } from "react";
import { findGithubPullRequestReadLink } from "@/components/github-pull-request-read-link";
import { findJiraIssueReadLink } from "@/components/jira-issue-read-link";
import type { ReadLinkProps } from "@/components/task/task-read-link-card";
import {
  type SynchronizedIntegrationId,
  useEnabledSynchronizedIntegrationIds,
} from "@/lib/synchronized-integrations";

export type ReadLink = {
  url: string;
  renderCard: (props: Omit<ReadLinkProps, "url">) => ReactNode;
  renderHoverCard: (
    props: Pick<ReadLinkProps, "observedStatus"> & { children: ReactNode },
  ) => ReactNode;
  renderTaskSuggestionDetails: () => ReactNode;
};

const READ_LINK_FINDERS: Record<SynchronizedIntegrationId, (url: string) => ReadLink | null> = {
  jira: findJiraIssueReadLink,
  github: findGithubPullRequestReadLink,
};

// The links whose page Hopla reads from an enabled integration, one integration after the other.
export function useReadLinks(urls: string[]): ReadLink[] {
  return useEnabledSynchronizedIntegrationIds().flatMap((id) =>
    urls.map(READ_LINK_FINDERS[id]).filter((readLink) => readLink !== null),
  );
}
