import { toLocalIsoDay } from "@hopla/backend/local-iso-day";
import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type RefObject, useRef, useState } from "react";
import { type DayPickerLocale, formatMonthDropdown } from "react-day-picker";
import { enUS } from "react-day-picker/locale/en-US";
import { fr } from "react-day-picker/locale/fr";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { TaskDialogPopover } from "@/components/task/task-dialog-popover";
import {
  PROPERTY_TRIGGER_CLASS_NAME,
  TaskPropertyActionIcon,
} from "@/components/task/task-property-trigger";
import { Calendar } from "@/components/ui/calendar";
import { Command, CommandItem, CommandList } from "@/components/ui/command";
import { PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { type TaskDetails, updateTask, type WaitingFor } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { formatLongDay, formatReadyToResume, formatSinceDay, parseLocalIsoDay } from "@/lib/format";
import { useToday } from "@/lib/today";
import { m } from "@/paraglide/messages.js";
import { getLocale, type Locale } from "@/paraglide/runtime.js";

const CALENDAR_LOCALES: Record<Locale, DayPickerLocale> = { en: enUS, fr };
const LISTED_YEAR_COUNT = 5;

function WaitingForDatePicker({
  waitingFor,
  onBack,
  onDateSelect,
}: {
  waitingFor: WaitingFor | null;
  onBack: () => void;
  onDateSelect: (isoDay: string) => void;
}) {
  const today = parseLocalIsoDay(useToday());
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const waitingForDay =
    waitingFor === null || waitingFor.isFulfilled ? undefined : parseLocalIsoDay(waitingFor.date);

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1 border-b px-2 py-2 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <IconChevronLeft className="size-4" aria-hidden />
        {m.waiting_for_kind_date()}
      </button>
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
      />
    </>
  );
}

function WaitingForMenu({
  waitingFor,
  listRef,
  onDateChange,
}: {
  waitingFor: WaitingFor | null;
  listRef: RefObject<HTMLDivElement | null>;
  onDateChange: (isoDay: string | null) => void;
}) {
  const [isChoosingDate, setIsChoosingDate] = useState(false);

  function goBackToOptions() {
    flushSync(() => setIsChoosingDate(false));
    listRef.current?.focus();
  }

  if (isChoosingDate) {
    return (
      <WaitingForDatePicker
        waitingFor={waitingFor}
        onBack={goBackToOptions}
        onDateSelect={onDateChange}
      />
    );
  }
  return (
    <Command defaultValue={waitingFor?.kind ?? "nothing"}>
      <CommandList ref={listRef} label={m.label_waiting_for()}>
        <CommandItem
          value="nothing"
          data-checked={waitingFor === null}
          onSelect={() => onDateChange(null)}
        >
          {m.waiting_for_nothing_set()}
        </CommandItem>
        <CommandItem
          value="date"
          data-checked={waitingFor?.kind === "date"}
          onSelect={() => setIsChoosingDate(true)}
        >
          {m.waiting_for_kind_date()}
          <IconChevronRight className="order-last" aria-hidden />
        </CommandItem>
      </CommandList>
    </Command>
  );
}

function describeWaitingFor(waitingFor: WaitingFor | null, today: string): string {
  if (waitingFor === null) {
    return m.waiting_for_nothing_set();
  }
  return waitingFor.isFulfilled
    ? formatReadyToResume(waitingFor.date, today)
    : m.waiting_for_until_day({ day: formatLongDay(waitingFor.date) });
}

export function TaskWaitingForField({ task }: { task: Pick<TaskDetails, "id" | "waitingFor"> }) {
  const [isOpen, setIsOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);
  const today = useToday();
  const queryClient = useQueryClient();
  const setWaitingFor = useMutation({
    mutationFn: (newWaitingFor: Omit<WaitingFor, "isFulfilled"> | null) =>
      updateTask(task.id, { waitingFor: newWaitingFor }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.waiting_for_edit_failed()),
  });

  const waitingFor = setWaitingFor.isPending
    ? setWaitingFor.variables && { ...setWaitingFor.variables, isFulfilled: false }
    : task.waitingFor;

  return (
    <TaskDialogPopover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger
        aria-label={m.waiting_for_edit_current({
          waitingFor: describeWaitingFor(waitingFor, today),
        })}
        className={cn(PROPERTY_TRIGGER_CLASS_NAME, "items-start text-left text-sm")}
      >
        {waitingFor?.isFulfilled === true ? (
          <span className="min-w-0 text-muted-foreground">
            <span className="text-status-waiting">{m.ready_to_resume()}</span>{" "}
            <span className="inline-block">{formatSinceDay(waitingFor.date, today)}</span>
          </span>
        ) : (
          <span className={cn("min-w-0", waitingFor === null && "text-muted-foreground")}>
            {describeWaitingFor(waitingFor, today)}
          </span>
        )}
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
        className="max-h-(--radix-popover-content-available-height) w-62 gap-0 overflow-y-auto p-0"
      >
        <WaitingForMenu
          waitingFor={waitingFor}
          listRef={listRef}
          onDateChange={(date) => {
            setWaitingFor.mutate(date === null ? null : { kind: "date", date });
            setIsOpen(false);
          }}
        />
      </PopoverContent>
    </TaskDialogPopover>
  );
}
