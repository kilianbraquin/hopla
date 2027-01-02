import { Link, useSearchParams } from "react-router";
import { TaskReferencePill } from "@/components/task/task-pill";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { AwaitedTask, WaitingFor } from "@/lib/api";
import { keepActiveTasks } from "@/lib/awaited-tasks";
import { formatLongDay } from "@/lib/format";
import { withSelectedTask } from "@/lib/selected-task";
import { useToday } from "@/lib/today";
import { hasLinkEvents } from "@/lib/waiting-for";
import { m } from "@/paraglide/messages.js";

function AwaitedTaskPillLink({ awaitedTask }: { awaitedTask: AwaitedTask }) {
  const [searchParams] = useSearchParams();
  // A tooltip that can be hovered stays open while the pointer goes towards it, which it does on the
  // way to the next pill.
  return (
    <Tooltip disableHoverableContent>
      <TooltipTrigger asChild>
        {/* Over the link of the row, which covers it. */}
        <Link
          to={{ search: withSelectedTask(searchParams, awaitedTask.id).toString() }}
          className="relative z-10 flex rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <TaskReferencePill task={awaitedTask} />
        </Link>
      </TooltipTrigger>
      {/* Its arrow covers the top of the pill, and would take the pointer from it. */}
      <TooltipContent className="pointer-events-none">{awaitedTask.title}</TooltipContent>
    </Tooltip>
  );
}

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
      return m.no_awaited_task_left();
    case "linkActivity":
      if (hasLinkEvents(waitingFor)) {
        return m.new_link_activity();
      }
      return waitingFor.links.length === 0
        ? m.waiting_for_link_activity_without_followed_link()
        : m.waiting_for_link_activity();
  }
}

export function TaskWaitingForSentence({ waitingFor }: { waitingFor: WaitingFor }) {
  const today = useToday();
  if (waitingFor.kind !== "tasks" || waitingFor.isFulfilled) {
    return <p className="text-xs text-muted-foreground">{describeWaitingFor(waitingFor, today)}</p>;
  }
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-1 text-xs text-muted-foreground [--task-reference-pill-width:auto]">
      {m.waiting_for_tasks()}
      {keepActiveTasks(waitingFor.tasks).map((awaitedTask) => (
        <AwaitedTaskPillLink key={awaitedTask.id} awaitedTask={awaitedTask} />
      ))}
    </div>
  );
}
