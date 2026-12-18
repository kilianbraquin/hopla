import { IconCheck } from "@tabler/icons-react";
import { cn } from "cn";
import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import {
  InboxRowAction,
  InboxSection,
  InboxSectionAction,
  PENDING_ROW_CLASS_NAME,
} from "@/components/inbox/inbox-section";
import { InboxSignalBadge } from "@/components/inbox/inbox-signal-badge";
import { LabelledStatusIcon } from "@/components/status-icon";
import { TaskContextMenu } from "@/components/task/task-context-menu";
import type { SignaledTask } from "@/lib/api";
import { useMarkTasksSeen } from "@/lib/inbox";
import { withoutSelectedTask, withSelectedTask } from "@/lib/selected-task";
import { m } from "@/paraglide/messages.js";

// As tall as a line of the title, so that the icon stays on its first line.
const STATUS_ICON_CLASS_NAME = "h-5 items-center";

function SignaledTaskRow({
  task,
  viewSearch,
  hasMenuOpen,
  onMenuTarget,
}: {
  task: SignaledTask;
  viewSearch: string;
  hasMenuOpen: boolean;
  onMenuTarget: (taskId: number) => void;
}) {
  const markSeen = useMarkTasksSeen();
  const selectedTaskSearch = withSelectedTask(new URLSearchParams(viewSearch), task.id).toString();

  function targetMenu() {
    onMenuTarget(task.id);
  }

  return (
    // A touch screen opens the menu from a long press, which sends no contextmenu event.
    <div
      role="listitem"
      aria-busy={markSeen.isPending}
      data-state={hasMenuOpen ? "open" : undefined}
      className={cn(
        "-mx-2 flex items-start rounded-md transition-colors duration-100 focus-within:bg-muted/50 hover:bg-muted/50 data-[state=open]:bg-muted",
        markSeen.isPending && PENDING_ROW_CLASS_NAME,
      )}
      onContextMenu={targetMenu}
      onPointerDown={targetMenu}
    >
      <Link
        to={{ search: selectedTaskSearch }}
        className="flex min-w-0 flex-1 items-start gap-3 rounded-md px-2 py-1.5 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <LabelledStatusIcon status={task.status} className={STATUS_ICON_CLASS_NAME} />
        <span className="min-w-0 flex-1 leading-5 wrap-break-word">
          <span className="mr-2">{task.title}</span>
          {task.signals.map((signal) => (
            <InboxSignalBadge key={`${signal.linkId}-${signal.kind}`} signal={signal} />
          ))}
        </span>
      </Link>
      <span className="flex shrink-0 items-center py-1 pr-1">
        <InboxRowAction
          label={m.action_mark_seen()}
          icon={<IconCheck aria-hidden />}
          onClick={() => markSeen.mutate([task])}
        />
      </span>
    </div>
  );
}

export function InboxSignaledTasks({ signaledTasks }: { signaledTasks: SignaledTask[] }) {
  const markAllSeen = useMarkTasksSeen();
  const [targetTaskId, setTargetTaskId] = useState<number | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const targetTask = signaledTasks.find((task) => task.id === targetTaskId);
  const [searchParams] = useSearchParams();
  const viewSearch = withoutSelectedTask(searchParams).toString();

  if (signaledTasks.length === 0) {
    return null;
  }

  return (
    <InboxSection
      title={m.inbox_signaled_tasks()}
      action={
        signaledTasks.length > 1 && (
          <InboxSectionAction
            label={m.inbox_mark_all_seen()}
            onClick={() => markAllSeen.mutate(signaledTasks)}
          />
        )
      }
    >
      <TaskContextMenu targetTask={targetTask} onOpenChange={setIsMenuOpen}>
        <div role="list">
          {signaledTasks.map((task) => (
            <SignaledTaskRow
              key={task.id}
              task={task}
              viewSearch={viewSearch}
              hasMenuOpen={isMenuOpen && task.id === targetTaskId}
              onMenuTarget={setTargetTaskId}
            />
          ))}
        </div>
      </TaskContextMenu>
    </InboxSection>
  );
}
