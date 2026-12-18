import { IconEye, IconPencil } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentType, ReactNode } from "react";
import { ActorLabel } from "@/components/task/task-actor";
import { Skeleton } from "@/components/ui/skeleton";
import ClaudeIcon from "@/icons/brands/claude.svg?react";
import { CLAUDE_ORANGE } from "@/lib/brand-colors";
import { useClaudeCodeSessionInfo } from "@/lib/claude-code-session-info";
import { claudeDesktopSessionLink, type ClaudeCodeSessionActor } from "@/lib/claude-session";
import { formatDayAndTime } from "@/lib/format";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { m } from "@/paraglide/messages.js";

// A session Claude Code does not know is named after its tool.
function ClaudeCodeSessionTitle({ session }: { session: ClaudeCodeSessionActor }) {
  const { data: sessionInfo, isPending } = useClaudeCodeSessionInfo(session.sessionId);
  if (isPending) {
    // An item is highlighted with the default color of a skeleton, which would hide it.
    return <Skeleton className="my-1 h-3 w-48 max-w-full bg-muted-foreground/20" />;
  }
  if (sessionInfo === null || sessionInfo === undefined) {
    return <ActorLabel actor={session} />;
  }
  return (
    <span className="line-clamp-2 font-medium" title={sessionInfo.title}>
      {sessionInfo.title}
    </span>
  );
}

function ClaudeCodeSessionName({ session }: { session: ClaudeCodeSessionActor }) {
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  return isClaudeCodeEnabled ? (
    <ClaudeCodeSessionTitle session={session} />
  ) : (
    <ActorLabel actor={session} />
  );
}

type SessionMenuComponents = {
  MenuItem: ComponentType<{ asChild?: boolean; children?: ReactNode }>;
  MenuLabel: ComponentType<{ className?: string; children?: ReactNode }>;
  MenuSeparator: ComponentType;
};

const GROUP_ICON_CLASS_NAME = "size-3.5 shrink-0";
const SESSION_ICON_CLASS_NAME = cn("size-3", CLAUDE_ORANGE, "*:text-inherit!");

function SessionMenuGroup({
  icon,
  label,
  sessions,
  MenuItem,
  MenuLabel,
}: {
  icon: ReactNode;
  label: string;
  sessions: ClaudeCodeSessionActor[];
} & Pick<SessionMenuComponents, "MenuItem" | "MenuLabel">) {
  if (sessions.length === 0) {
    return null;
  }
  return (
    <>
      <MenuLabel className="flex items-center gap-1.5">
        {icon}
        {label}
      </MenuLabel>
      {sessions.map((session) => (
        <MenuItem key={session.id} asChild>
          <a href={claudeDesktopSessionLink(session.sessionId)}>
            <span className="flex min-w-0 flex-col">
              <ClaudeCodeSessionName session={session} />
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <ClaudeIcon aria-hidden className={SESSION_ICON_CLASS_NAME} />
                {formatDayAndTime(session.lastActivityAt)}
              </span>
            </span>
          </a>
        </MenuItem>
      ))}
    </>
  );
}

export function ClaudeCodeSessionMenuItems({
  sessions,
  MenuItem,
  MenuLabel,
  MenuSeparator,
}: { sessions: ClaudeCodeSessionActor[] } & SessionMenuComponents) {
  const sessionsThatChangedTask = sessions.filter((session) => session.hasChangedTask);
  const sessionsThatOnlyReadTask = sessions.filter((session) => !session.hasChangedTask);
  return (
    <>
      <SessionMenuGroup
        icon={<IconPencil aria-hidden className={GROUP_ICON_CLASS_NAME} />}
        label={m.session_changed_task()}
        sessions={sessionsThatChangedTask}
        MenuItem={MenuItem}
        MenuLabel={MenuLabel}
      />
      {sessionsThatChangedTask.length > 0 && sessionsThatOnlyReadTask.length > 0 && (
        <MenuSeparator />
      )}
      <SessionMenuGroup
        icon={<IconEye aria-hidden className={GROUP_ICON_CLASS_NAME} />}
        label={m.session_only_read_task()}
        sessions={sessionsThatOnlyReadTask}
        MenuItem={MenuItem}
        MenuLabel={MenuLabel}
      />
    </>
  );
}
