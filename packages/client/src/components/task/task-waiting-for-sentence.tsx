import type { WaitingFor } from "@/lib/api";
import { formatLongDay, formatReadyToResume } from "@/lib/format";
import { useToday } from "@/lib/today";
import { m } from "@/paraglide/messages.js";

export function TaskWaitingForSentence({ waitingFor }: { waitingFor: WaitingFor }) {
  const today = useToday();
  if (waitingFor.isFulfilled) {
    return (
      <span className="block text-xs font-medium text-status-waiting">
        {formatReadyToResume(waitingFor.date, today)}
      </span>
    );
  }
  return (
    <span className="block text-xs text-muted-foreground">
      {m.waiting_until({ day: formatLongDay(waitingFor.date) })}
    </span>
  );
}
