import { IconWorld } from "@tabler/icons-react";
import { cn } from "cn";
import { StruckThroughIcon } from "@/components/struck-through-icon";
import { LINK_SERVICES } from "@/lib/link-services";
import type { LinkService } from "@/lib/links";

export function WebIcon() {
  return <IconWorld className="shrink-0 text-muted-foreground" aria-hidden />;
}

// The globe of `WebIcon`, drawn again as wide as the other icons drawn by hand.
const GLOBE_PATH =
  "M1.5 8a6.5 6.5 0 1 0 13 0a6.5 6.5 0 0 0 -13 0M2 5.8h12M2 10.2h12M7.7 1.5a12 12 0 0 0 0 13M8.3 1.5a12 12 0 0 1 0 13";

export function NoLinkIcon() {
  return <StruckThroughIcon svgPath={GLOBE_PATH} />;
}

export function LinkServiceIcon({ service }: { service: LinkService }) {
  const { Icon, iconClassName } = LINK_SERVICES[service];
  return <Icon className={cn("shrink-0", iconClassName)} aria-hidden />;
}
