import { cn } from "cn";
import type { Signal } from "@/lib/api";
import { describeSignal } from "@/lib/signals";

export function TaskSignals({ signals }: { signals: Signal[] }) {
  return (
    <span className="flex min-w-0 flex-wrap gap-x-4 text-xs text-muted-foreground">
      {signals.map((signal) => {
        const { label, className: iconClassName, Icon } = describeSignal(signal);
        return (
          <span
            key={`${signal.linkId}-${signal.kind}`}
            className="flex h-5 min-w-0 items-center gap-1.5"
          >
            <Icon className={cn("size-3.5 shrink-0", iconClassName)} aria-hidden />
            {/* A project of Jira names its own statuses, which can be longer than the row. */}
            <span className="truncate">{label}</span>
          </span>
        );
      })}
    </span>
  );
}
