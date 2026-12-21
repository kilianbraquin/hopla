import { cn } from "cn";
import type { ReactNode } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Skeleton } from "@/components/ui/skeleton";
import { describeLinkStatus, type LinkStatus } from "@/lib/link-statuses";

const CARD_WIDTH_IN_PIXELS = 288;
const CARD_OFFSET_IN_PIXELS = 4;
const OPEN_DELAY_IN_MILLISECONDS = 300;
const CLOSE_DELAY_IN_MILLISECONDS = 150;

export function LinkHoverCard({ card, children }: { card: ReactNode; children: ReactNode }) {
  return (
    <HoverCard openDelay={OPEN_DELAY_IN_MILLISECONDS} closeDelay={CLOSE_DELAY_IN_MILLISECONDS}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent
        side="bottom"
        sideOffset={CARD_OFFSET_IN_PIXELS}
        className="p-3 text-xs"
        style={{ width: CARD_WIDTH_IN_PIXELS }}
        // React hands a click in the card to the ancestors of its trigger, though the card is
        // drawn outside of them: a row that is a link would take it as a click on itself.
        onClick={(event) => event.stopPropagation()}
      >
        {card}
      </HoverCardContent>
    </HoverCard>
  );
}

export function LinkCardProperties({ children }: { children: ReactNode }) {
  return (
    <dl className="mt-3 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-x-2 gap-y-0.5 border-t pt-2">
      {children}
    </dl>
  );
}

export function LinkCardProperty({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <>
      <dt className="flex h-6 items-center text-muted-foreground">{label}</dt>
      <dd className="flex min-h-6 min-w-0 items-center gap-1.5">{children}</dd>
    </>
  );
}

export function LinkCardStatus({ status }: { status: LinkStatus }) {
  const { label, tintClassName } = describeLinkStatus(status);
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-0 items-center rounded-sm px-1.5 font-medium",
        tintClassName,
      )}
    >
      <span className="truncate">{label}</span>
    </span>
  );
}

// Each skeleton is as tall as the line it stands for: a card with a title on one line and four
// properties keeps its layout once its page is read.
export function LinkCardSkeleton() {
  return (
    <div aria-busy>
      <div className="flex h-4 items-center">
        <Skeleton className="h-3 w-28" />
      </div>
      <div className="mt-1.5 flex h-5 items-center">
        <Skeleton className="h-3.5 w-full" />
      </div>
      <LinkCardProperties>
        <LinkCardPropertySkeleton valueClassName="h-5 w-20 rounded-sm" />
        <LinkCardPropertySkeleton valueClassName="h-3 w-28" />
        <LinkCardPropertySkeleton valueClassName="h-3 w-24" />
        <LinkCardPropertySkeleton valueClassName="h-3 w-16" />
      </LinkCardProperties>
    </div>
  );
}

function LinkCardPropertySkeleton({ valueClassName }: { valueClassName: string }) {
  return (
    <LinkCardProperty label={<Skeleton className="h-3 w-12" />}>
      <Skeleton className={valueClassName} />
    </LinkCardProperty>
  );
}

export function UnavailableLinkCard({ message, url }: { message: string; url: string }) {
  return (
    <>
      <p className="text-muted-foreground">{message}</p>
      <p className="mt-1 break-all">{url}</p>
    </>
  );
}
