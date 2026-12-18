import { IconWorld } from "@tabler/icons-react";
import { cn } from "cn";
import { LINK_SERVICES } from "@/lib/link-services";
import type { LinkService } from "@/lib/links";

export function WebIcon() {
  return <IconWorld className="shrink-0 text-muted-foreground" aria-hidden />;
}

export function LinkServiceIcon({ service }: { service: LinkService }) {
  const { Icon, iconClassName } = LINK_SERVICES[service];
  return <Icon className={cn("shrink-0", iconClassName)} aria-hidden />;
}
