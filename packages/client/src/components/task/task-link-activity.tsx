import { IconEyeCheck } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useLinksOfEnabledIntegrations } from "@/components/integration-links";
import { TaskWaitingForCard } from "@/components/task/task-waiting-for-card";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { type FollowedLink, type LinkEvent, setLinkEventsSeen } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { showUndoToast } from "@/lib/undo-toast";
import { m } from "@/paraglide/messages.js";

function MarkLinkEventsSeenButton({ events }: { events: LinkEvent[] }) {
  const queryClient = useQueryClient();
  const markSeen = useMutation({
    mutationFn: (seenEvents: LinkEvent[]) => setLinkEventsSeen(seenEvents, true),
    onSuccess: (_data, seenEvents) => {
      showUndoToast(queryClient, {
        message: m.link_events_marked_seen(),
        undo: () => setLinkEventsSeen(seenEvents, false),
      });
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.link_events_mark_seen_failed()),
  });
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={m.link_events_mark_seen()}
          className="text-muted-foreground hover:text-foreground"
          disabled={markSeen.isPending}
          onClick={() => markSeen.mutate(events)}
        >
          <IconEyeCheck aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{m.link_events_mark_seen()}</TooltipContent>
    </Tooltip>
  );
}

export function TaskLinkActivity({ followedLinks }: { followedLinks: FollowedLink[] }) {
  const integrationLinks = useLinksOfEnabledIntegrations(followedLinks.map(({ url }) => url));

  // The settings, which tell the enabled integrations, can be read after the task.
  if (integrationLinks.length === 0) {
    return null;
  }
  return (
    <TaskWaitingForCard title={m.unseen_link_activity()}>
      <ul>
        {followedLinks.map(({ url, events }) => (
          <li
            key={url}
            className="-mx-2 flex items-start rounded-md transition-colors duration-100 hover:bg-muted/50"
          >
            {integrationLinks.find((link) => link.url === url)?.renderActivity?.(events)}
            <MarkLinkEventsSeenButton events={events} />
          </li>
        ))}
      </ul>
    </TaskWaitingForCard>
  );
}
