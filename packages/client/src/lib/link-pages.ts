import { useQuery } from "@tanstack/react-query";
import { fetchLinkPage } from "@/lib/api";
import { THIRD_PARTY_NETWORK_MODE } from "@/lib/network-modes";

const PAGE_FRESHNESS_IN_MILLISECONDS = 60_000;
const WEB_PROTOCOLS = ["http:", "https:"];

export function useLinkPage(url: string) {
  return useQuery({
    queryKey: ["link-page", url],
    queryFn: () => fetchLinkPage(url),
    networkMode: THIRD_PARTY_NETWORK_MODE,
    // A link may lead out of the web, to an application or to a file: it has no page to read.
    enabled: WEB_PROTOCOLS.includes(new URL(url).protocol),
    staleTime: PAGE_FRESHNESS_IN_MILLISECONDS,
    // The backend may ask the site of the link at each read: the polling of the other queries
    // would have it do so every few seconds.
    refetchInterval: false,
  });
}
