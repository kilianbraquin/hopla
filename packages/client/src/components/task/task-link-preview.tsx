import type { ReactNode } from "react";
import { useReadLinksOfEnabledIntegrations } from "@/components/read-links";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { LinkStatus } from "@/lib/link-statuses";

export function LinkPreview({
  url,
  observedStatus,
  children,
}: {
  url: string;
  observedStatus: LinkStatus | undefined;
  children: ReactNode;
}) {
  const [readLink] = useReadLinksOfEnabledIntegrations([url]);
  if (readLink !== undefined) {
    return readLink.renderHoverCard({ observedStatus, children });
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent className="break-all">{url}</TooltipContent>
    </Tooltip>
  );
}
