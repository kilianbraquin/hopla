import { cn } from "cn";
import type { ComponentProps } from "react";
import { LinkSkeleton } from "@/components/link-skeleton";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { LinkRow } from "@/components/task/task-link-row";
import type { SvgIcon } from "@/lib/link-services";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";
import { m } from "@/paraglide/messages.js";

type LinkStatusDescription = {
  label: string;
  className: string;
  IconReplacingLogo?: SvgIcon;
};

function IntegrationLinkIcon({
  service,
  status,
}: {
  service: SynchronizedIntegrationId;
  status: LinkStatusDescription | undefined;
}) {
  if (status?.IconReplacingLogo === undefined) {
    return <LinkServiceIcon service={service} />;
  }
  const { IconReplacingLogo, className } = status;
  return <IconReplacingLogo className={cn("shrink-0", className)} aria-hidden />;
}

function LinkStatusLabel({ status: { label, className } }: { status: LinkStatusDescription }) {
  return (
    <span className={cn("max-w-1/2 shrink-0 text-right wrap-break-word", className)}>{label}</span>
  );
}

type IntegrationLinkPage = {
  title: string;
  status: LinkStatusDescription;
};

export function IntegrationLinkRow({
  service,
  reference,
  isPending,
  page,
  children,
  ...rowProps
}: {
  url: string;
  service: SynchronizedIntegrationId;
  reference: string;
  // Until a first read answers or fails. The isPending of a query is true again at each read that
  // follows a failed one, and the skeleton would take the place of the failure.
  isPending: boolean;
  page: IntegrationLinkPage | null;
} & ComponentProps<"a">) {
  const status = page?.status;
  const isUnavailable = !isPending && page === null;

  return (
    <LinkRow
      {...rowProps}
      icon={<IntegrationLinkIcon service={service} status={status} />}
      aria-busy={isPending}
    >
      <span className="wrap-break-word">
        {isPending ? (
          <LinkSkeleton className="inline-block h-3.5 w-32 align-middle" />
        ) : (
          (page?.title ?? reference)
        )}
      </span>
      <span className="flex justify-between gap-3 text-xs text-muted-foreground">
        <span className="min-w-0 wrap-break-word">
          {isUnavailable ? m.link_page_read_failed() : reference}
        </span>
        {status !== undefined && <LinkStatusLabel status={status} />}
        {isPending && (
          <span className="flex h-4 shrink-0 items-center">
            <LinkSkeleton className="h-3 w-16" />
          </span>
        )}
      </span>
      {children}
    </LinkRow>
  );
}
