import { canonicalAddressOf } from "@hopla/backend/link-addresses";
import { IconMessageCircle } from "@tabler/icons-react";
import type { Signal } from "@/lib/api";
import {
  GITHUB_CHECKS_CLASS_NAMES,
  GITHUB_CHECKS_ICONS,
  GITHUB_CHECKS_LABELS_IN_SENTENCE,
} from "@/lib/github-pull-requests";
import type { SvgIcon } from "@/lib/link-services";
import { recognizeLink, sortLinks } from "@/lib/links";
import {
  type LinkStatusOf,
  SYNCHRONIZED_INTEGRATION_IDS,
  SYNCHRONIZED_INTEGRATIONS,
  type SynchronizedIntegrationId,
} from "@/lib/synchronized-integrations";

type SignalIconDescription = {
  className: string;
  Icon: SvgIcon;
};

export type CommentsOrChecksSignal = Extract<Signal, { kind: "comments" | "checks" }>;

export function describeSignalIcon(signal: CommentsOrChecksSignal): SignalIconDescription {
  switch (signal.kind) {
    case "comments":
      return { className: "text-muted-foreground", Icon: IconMessageCircle };
    case "checks":
      return {
        className: GITHUB_CHECKS_CLASS_NAMES[signal.value.state],
        Icon: GITHUB_CHECKS_ICONS[signal.value.state],
      };
  }
}

function labelStatusSignalInSentence<Id extends SynchronizedIntegrationId>(
  status: LinkStatusOf<Id>,
): string {
  return SYNCHRONIZED_INTEGRATIONS[status.service].labelStatusSignalInSentence(status);
}

export function labelSignalInSentence(signal: Signal): string {
  switch (signal.kind) {
    case "status":
      return labelStatusSignalInSentence(signal.value);
    case "comments":
      return SYNCHRONIZED_INTEGRATIONS[signal.value.service].commentsSignalLabelInSentence;
    case "checks":
      return GITHUB_CHECKS_LABELS_IN_SENTENCE[signal.value.state];
  }
}

export type SignaledPage = {
  canonicalAddress: string;
  service: SynchronizedIntegrationId;
  reference: string;
  signals: Signal[];
};

const SIGNAL_KIND_RANKS: Record<Signal["kind"], number> = { status: 0, comments: 1, checks: 2 };

export function sortSignalsByKind(signals: Signal[]): Signal[] {
  return signals.toSorted(
    (signal, otherSignal) => SIGNAL_KIND_RANKS[signal.kind] - SIGNAL_KIND_RANKS[otherSignal.kind],
  );
}

function keepOneSignalOfEachKind(signals: Signal[]): Signal[] {
  return signals.filter(
    (signal) => signals.find((otherSignal) => otherSignal.kind === signal.kind) === signal,
  );
}

function labelSignaledLink(url: string): string {
  const recognizedLink = recognizeLink(url);
  if (recognizedLink === null) {
    throw new Error(`The signaled link ${url} leads to no page of an integration`);
  }
  return recognizedLink.label;
}

function listSignaledPagesOfService(
  signals: Signal[],
  service: SynchronizedIntegrationId,
): SignaledPage[] {
  const signalsOfService = signals.filter((signal) => signal.value.service === service);
  const sortedUrls = sortLinks(signalsOfService.map((signal) => signal.url));
  const urlByCanonicalAddress = new Map(sortedUrls.map((url) => [canonicalAddressOf(url), url]));
  return Array.from(urlByCanonicalAddress, ([canonicalAddress, url]) => ({
    canonicalAddress,
    service,
    // From the URL of a link, as the canonical address loses the case of a repository.
    reference: labelSignaledLink(url),
    signals: sortSignalsByKind(
      keepOneSignalOfEachKind(
        signalsOfService.filter((signal) => canonicalAddressOf(signal.url) === canonicalAddress),
      ),
    ),
  }));
}

// Several links can lead to one page, such as a pull request and one of its reviews: each has the
// signals of that page, which are listed once.
export function listSignaledPages(signals: Signal[]): SignaledPage[] {
  return SYNCHRONIZED_INTEGRATION_IDS.flatMap((service) =>
    listSignaledPagesOfService(signals, service),
  );
}
