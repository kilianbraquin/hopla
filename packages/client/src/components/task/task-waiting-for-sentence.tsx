import type { WaitingFor } from "@/lib/api";
import { keepActiveTasks } from "@/lib/awaited-tasks";
import { formatLongDay } from "@/lib/format";
import { useToday } from "@/lib/today";
import { hasLinkEvents } from "@/lib/waiting-for";
import { m } from "@/paraglide/messages.js";

function describeWaitingForDate(
  { date, isFulfilled }: Extract<WaitingFor, { kind: "date" }>,
  today: string,
): string {
  if (!isFulfilled) {
    return m.waiting_until({ day: formatLongDay(date) });
  }
  return date === today
    ? m.waiting_ended_today()
    : m.waiting_ended_on_day({ day: formatLongDay(date) });
}

function describeWaitingFor(waitingFor: WaitingFor, today: string): string {
  switch (waitingFor.kind) {
    case "date":
      return describeWaitingForDate(waitingFor, today);
    case "tasks":
      return waitingFor.isFulfilled
        ? m.no_awaited_task_left()
        : m.waiting_for_tasks({ count: keepActiveTasks(waitingFor.tasks).length });
    case "linkActivity":
      return hasLinkEvents(waitingFor) ? m.new_link_activity() : m.waiting_for_link_activity();
  }
}

export function TaskWaitingForSentence({ waitingFor }: { waitingFor: WaitingFor }) {
  const today = useToday();
  return <p className="text-xs text-muted-foreground">{describeWaitingFor(waitingFor, today)}</p>;
}
