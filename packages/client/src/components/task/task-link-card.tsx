import { cn } from "cn";
import type { ReactNode } from "react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";
import { Skeleton } from "@/components/ui/skeleton";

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

export function LinkCardProperty({ label, children }: { label: string; children: ReactNode }) {
  return (
    <>
      <dt className="flex h-6 items-center text-muted-foreground">{label}</dt>
      <dd className="flex min-h-6 min-w-0 items-center gap-1.5">{children}</dd>
    </>
  );
}

export function LinkCardStatus({ className, children }: { className: string; children: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 min-w-0 items-center rounded-sm px-1.5 font-medium",
        className,
      )}
    >
      <span className="truncate">{children}</span>
    </span>
  );
}

export function LinkCardSkeleton() {
  return (
    <div className="flex flex-col gap-2" aria-busy>
      <Skeleton className="h-4 w-24" />
      <Skeleton className="h-5 w-full" />
      <Skeleton className="mt-2 h-24 w-full" />
    </div>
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
