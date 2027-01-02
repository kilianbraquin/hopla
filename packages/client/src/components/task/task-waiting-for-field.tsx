import { toLocalIsoDay } from "@hopla/backend/local-iso-day";
import { IconBellFilled, IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type ReactNode, type RefObject, useRef, useState } from "react";
import { type DayPickerLocale, formatMonthDropdown } from "react-day-picker";
import { enUS } from "react-day-picker/locale/en-US";
import { fr } from "react-day-picker/locale/fr";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { TaskAwaitedTaskPicker } from "@/components/task/task-awaited-task-picker";
import { TaskDialogPopover } from "@/components/task/task-dialog-popover";
import {
  PROPERTY_TRIGGER_CLASS_NAME,
  TaskPropertyActionIcon,
} from "@/components/task/task-property-trigger";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandItem, CommandList } from "@/components/ui/command";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { setWaitingFor, type TaskDetails, type WaitingFor } from "@/lib/api";
import { keepActiveTasks } from "@/lib/awaited-tasks";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { formatLongDay, parseLocalIsoDay } from "@/lib/format";
import { useFollowableUrls } from "@/lib/link-events";
import { useToday } from "@/lib/today";
import { showUndoToast } from "@/lib/undo-toast";
import { hasLinkEvents, isFulfilledOrHasLinkEvents } from "@/lib/waiting-for";
import { m } from "@/paraglide/messages.js";
import { getLocale, type Locale } from "@/paraglide/runtime.js";

const CALENDAR_LOCALES: Record<Locale, DayPickerLocale> = { en: enUS, fr };
const LISTED_YEAR_COUNT = 5;

function WaitingForMenuScreen({
  label,
  className,
  onBack,
  children,
}: {
  label: string;
  className?: string;
  onBack: () => void;
  children: ReactNode;
}) {
  return (
    <div className={cn("flex flex-col", className)}>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 border-b px-2 py-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <IconChevronLeft className="size-4" aria-hidden />
        {label}
      </button>
      {children}
    </div>
  );
}

function WaitingForCalendar({
  waitingFor,
  onDateSelect,
}: {
  waitingFor: WaitingFor | null;
  onDateSelect: (isoDay: string) => void;
}) {
  const today = parseLocalIsoDay(useToday());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const waitingForDay =
    waitingFor?.kind === "date" && !waitingFor.isFulfilled
      ? parseLocalIsoDay(waitingFor.date)
      : undefined;

  return (
    <Calendar
      mode="single"
      required
      autoFocus
      locale={CALENDAR_LOCALES[getLocale()]}
      captionLayout="dropdown"
      formatters={{ formatMonthDropdown }}
      startMonth={tomorrow}
      endMonth={new Date(tomorrow.getFullYear() + LISTED_YEAR_COUNT - 1, 11)}
      defaultMonth={waitingForDay}
      disabled={{ before: tomorrow }}
      selected={waitingForDay}
      onSelect={(day) => onDateSelect(toLocalIsoDay(day))}
      // Important, as the colors that a day takes when hovered win over the ones of the selected day.
      classNames={{
        day_button:
          "data-[selected-single=true]:bg-foreground! data-[selected-single=true]:text-background!",
      }}
    />
  );
}

function WaitingForMenu({
  task,
  waitingFor,
  listRef,
  onWaitingForChange,
  onClose,
}: {
  task: Pick<TaskDetails, "id" | "project" | "links">;
  waitingFor: WaitingFor | null;
  listRef: RefObject<HTMLDivElement | null>;
  onWaitingForChange: (waitingFor: WaitingFor | null) => void;
  onClose: () => void;
}) {
  const [openedKind, setOpenedKind] = useState<WaitingFor["kind"] | null>(null);
  const followableUrls = useFollowableUrls(task.links);
  const isWaitingForLinkActivity = waitingFor?.kind === "linkActivity";

  function goBackToOptions() {
    flushSync(() => setOpenedKind(null));
    listRef.current?.focus();
  }

  if (openedKind === "date") {
    return (
      <WaitingForMenuScreen label={m.waiting_for_kind_date()} onBack={goBackToOptions}>
        <WaitingForCalendar
          waitingFor={waitingFor}
          onDateSelect={(date) => {
            onWaitingForChange({ kind: "date", date, isFulfilled: false });
            onClose();
          }}
        />
      </WaitingForMenuScreen>
    );
  }
  if (openedKind === "tasks") {
    return (
      <WaitingForMenuScreen
        label={m.waiting_for_kind_tasks()}
        className="w-96 max-w-[calc(100vw-2rem)]"
        onBack={goBackToOptions}
      >
        <TaskAwaitedTaskPicker
          task={task}
          awaitedTasks={waitingFor?.kind === "tasks" ? waitingFor.tasks : []}
          onAwaitedTasksChange={(tasks) =>
            onWaitingForChange(
              tasks.length === 0
                ? null
                : { kind: "tasks", tasks, isFulfilled: keepActiveTasks(tasks).length === 0 },
            )
          }
        />
      </WaitingForMenuScreen>
    );
  }
  return (
    <Command className="w-62" defaultValue={waitingFor?.kind ?? "nothing"}>
      <CommandList ref={listRef} label={m.label_waiting_for()}>
        <CommandItem
          value="nothing"
          data-checked={waitingFor === null}
          onSelect={() => {
            onWaitingForChange(null);
            onClose();
          }}
        >
          {m.waiting_for_nothing_set()}
        </CommandItem>
        {/* An agent can set it on a task without a link to follow. */}
        {(followableUrls.length > 0 || isWaitingForLinkActivity) && (
          <CommandItem
            value="linkActivity"
            data-checked={isWaitingForLinkActivity}
            onSelect={() => {
              if (!isWaitingForLinkActivity) {
                onWaitingForChange({
                  kind: "linkActivity",
                  links: followableUrls.map((url) => ({ url, events: [] })),
                });
              }
              onClose();
            }}
          >
            {m.waiting_for_kind_link_activity()}
          </CommandItem>
        )}
        <CommandItem
          value="date"
          data-checked={waitingFor?.kind === "date"}
          onSelect={() => setOpenedKind("date")}
        >
          {m.waiting_for_kind_date()}
          <IconChevronRight className="order-last" aria-hidden />
        </CommandItem>
        <CommandItem
          value="tasks"
          data-checked={waitingFor?.kind === "tasks"}
          onSelect={() => setOpenedKind("tasks")}
        >
          {m.waiting_for_kind_tasks()}
          <IconChevronRight className="order-last" aria-hidden />
        </CommandItem>
      </CommandList>
    </Command>
  );
}

type WaitingForChange = {
  previousWaitingFor: WaitingFor | null;
  newWaitingFor: WaitingFor | null;
};

function isClearingSeveralAwaitedTasks({
  previousWaitingFor,
  newWaitingFor,
}: WaitingForChange): boolean {
  return (
    previousWaitingFor?.kind === "tasks" &&
    previousWaitingFor.tasks.length > 1 &&
    newWaitingFor?.kind !== "tasks"
  );
}

function describeWaitingForDate(
  { date, isFulfilled }: Extract<WaitingFor, { kind: "date" }>,
  today: string,
): string {
  if (!isFulfilled) {
    return m.waiting_for_until_day({ day: formatLongDay(date) });
  }
  return date === today
    ? m.waiting_for_ended_today()
    : m.waiting_for_ended_on_day({ day: formatLongDay(date) });
}

function describeWaitingFor(waitingFor: WaitingFor | null, today: string): string {
  if (waitingFor === null) {
    return m.waiting_for_nothing_set();
  }
  switch (waitingFor.kind) {
    case "date":
      return describeWaitingForDate(waitingFor, today);
    case "tasks":
      return waitingFor.isFulfilled
        ? m.no_awaited_task_left()
        : m.waiting_for_task_count({ count: keepActiveTasks(waitingFor.tasks).length });
    case "linkActivity":
      if (hasLinkEvents(waitingFor)) {
        return m.new_link_activity();
      }
      return waitingFor.links.length === 0
        ? m.waiting_for_kind_link_activity_without_followed_link()
        : m.waiting_for_kind_link_activity();
  }
}

export function TaskWaitingForField({
  task,
}: {
  task: Pick<TaskDetails, "id" | "project" | "links" | "waitingFor">;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const today = useToday();
  const queryClient = useQueryClient();
  const changeWaitingFor = useMutation({
    // Each checked task saves the whole list, so the last list must be the last one written.
    scope: { id: `waiting-for-${task.id}` },
    mutationFn: ({ newWaitingFor }: WaitingForChange) => setWaitingFor(task.id, newWaitingFor),
    onSuccess: (_data, change) => {
      if (isClearingSeveralAwaitedTasks(change)) {
        showUndoToast(queryClient, {
          message: m.awaited_tasks_cleared(),
          undo: () => setWaitingFor(task.id, change.previousWaitingFor),
        });
      }
      return invalidateDatabaseQueries(queryClient);
    },
    onError: () => toast.error(m.waiting_for_edit_failed()),
  });

  const waitingFor = changeWaitingFor.isPending
    ? changeWaitingFor.variables.newWaitingFor
    : task.waitingFor;
  const waitingForDescription = describeWaitingFor(waitingFor, today);

  return (
    <TaskDialogPopover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={m.waiting_for_edit_current({ waitingFor: waitingForDescription })}
        className={cn(PROPERTY_TRIGGER_CLASS_NAME, "items-start text-left text-sm")}
      >
        <span className={cn("min-w-0", waitingFor === null && "text-muted-foreground")}>
          {isFulfilledOrHasLinkEvents(waitingFor) && (
            <IconBellFilled className="mr-1 inline size-3.5 align-[-2px]" aria-hidden />
          )}
          {waitingForDescription}
        </span>
        <TaskPropertyActionIcon className="mt-0.5" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        collisionPadding={16}
        aria-label={m.label_waiting_for()}
        // Without a field, nothing but the list can send the keys to the options.
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          listRef.current?.focus();
        }}
        // The buttons of the calendar leave the arrows unused, which would select another task.
        onKeyDown={(event) => {
          if (event.key === "ArrowUp" || event.key === "ArrowDown") {
            event.stopPropagation();
          }
        }}
        className="max-h-(--radix-popover-content-available-height) w-auto gap-0 overflow-y-auto p-0"
      >
        <WaitingForMenu
          task={task}
          waitingFor={waitingFor}
          listRef={listRef}
          onWaitingForChange={(newWaitingFor) =>
            changeWaitingFor.mutate({ previousWaitingFor: waitingFor, newWaitingFor })
          }
          onClose={() => setIsOpen(false)}
        />
      </PopoverContent>
    </TaskDialogPopover>
  );
}
