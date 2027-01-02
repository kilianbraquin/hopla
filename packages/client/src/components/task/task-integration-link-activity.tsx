import { LinkSkeleton } from "@/components/link-skeleton";
import { LinkServiceIcon } from "@/components/task/task-link-icon";
import { LINK_ROW_ICON_CLASS_NAME } from "@/components/task/task-link-row";
import type { SynchronizedIntegrationId } from "@/lib/synchronized-integrations";

export function IntegrationLinkActivity({
  url,
  service,
  title,
  isPending,
  sentences,
}: {
  url: string;
  service: SynchronizedIntegrationId;
  title: string;
  isPending: boolean;
  sentences: string[];
}) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      aria-busy={isPending}
      className="flex min-w-0 flex-1 gap-3 rounded-md px-2 py-1.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <span className={LINK_ROW_ICON_CLASS_NAME}>
        <LinkServiceIcon service={service} />
      </span>
      <span className="min-w-0 flex-1 wrap-break-word">
        {isPending ? <LinkSkeleton className="inline-block h-3.5 w-32 align-middle" /> : title}
        {sentences.map((sentence) => (
          <span key={sentence} className="block text-muted-foreground">
            {sentence}
          </span>
        ))}
      </span>
    </a>
  );
}
