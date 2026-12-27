import { IconArrowsLeftRight, IconFolders, IconHistory, IconTrash } from "@tabler/icons-react";
import { useQuery } from "@tanstack/react-query";
import { type ComponentProps, type ReactNode, useState } from "react";
import { TagIcon } from "@/components/tag-icon";
import { TaskDeleteDialog } from "@/components/task/task-delete-dialog";
import {
  TaskProjectOptions,
  useTaskProjectControls,
} from "@/components/task/task-project-controls";
import { TaskParentTaskMenuItems } from "@/components/task/task-parent-task-controls";
import { TaskParentTaskDialog } from "@/components/task/task-parent-task-picker";
import { ClaudeCodeSessionMenuItems } from "@/components/task/task-session-menu-items";
import {
  type SubtaskProjectChange,
  SubtaskProjectChangeDialog,
} from "@/components/task/task-subtask-project-change-dialog";
import { useTaskTagControls } from "@/components/task/task-tag-controls";
import { TaskStatusOptions, useTaskStatusControls } from "@/components/task/task-status-controls";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { WorkingDirectoryContextMenuItems } from "@/components/working-directory-actions";
import type { TaskSummary } from "@/lib/api";
import { hasClaudeCodeSession, type ClaudeCodeSessionActor } from "@/lib/claude-session";
import { keepMenuOpenOnSelect } from "@/lib/menu";
import { useTaskNewSessionPrompt } from "@/lib/new-session-prompt";
import { useIsIntegrationEnabled } from "@/lib/settings";
import { useProjectWorkingDirectories } from "@/lib/working-directories";
import { taskQueryOptions } from "@/lib/task-query";
import { ACTIVE_STATUSES, ARCHIVED_STATUSES } from "@/lib/task-statuses";
import { m } from "@/paraglide/messages.js";

// The summary of a task does not hold its sessions: they are read once the menu opens.
function useClaudeCodeSessions(taskId: number): ClaudeCodeSessionActor[] {
  const { data: task } = useQuery(taskQueryOptions(String(taskId)));
  return task?.actors.filter(hasClaudeCodeSession) ?? [];
}

function ResumeSessionMenuItem({ sessions }: { sessions: ClaudeCodeSessionActor[] }) {
  if (sessions.length === 0) {
    return null;
  }
  return (
    <ContextMenuSub>
      <ContextMenuSubTrigger className="gap-2.5">
        <IconHistory aria-hidden />
        {m.session_resume()}
      </ContextMenuSubTrigger>
      <ContextMenuSubContent className="w-80">
        <ClaudeCodeSessionMenuItems
          sessions={sessions}
          MenuItem={ContextMenuItem}
          MenuLabel={ContextMenuLabel}
          MenuSeparator={ContextMenuSeparator}
        />
      </ContextMenuSubContent>
    </ContextMenuSub>
  );
}

// As far from its icon as the label of a submenu is, which it is listed with.
function AlignedContextMenuItem(props: ComponentProps<typeof ContextMenuItem>) {
  return <ContextMenuItem {...props} className="gap-2.5" />;
}

type MenuTask = Pick<
  TaskSummary,
  "id" | "title" | "status" | "project" | "parentTask" | "subtaskProgress" | "tags" | "links"
>;

function TaskMenuItems({
  task,
  onSubtaskProjectChange,
  onParentTaskChoose,
  onDelete,
}: {
  task: MenuTask;
  onSubtaskProjectChange: (projectChange: SubtaskProjectChange) => void;
  onParentTaskChoose: () => void;
  onDelete: () => void;
}) {
  const { status, changeStatus } = useTaskStatusControls(task);
  const { projects, projectValue, changeProject } = useTaskProjectControls(
    task,
    onSubtaskProjectChange,
  );
  const { tags, isTagAssigned, toggleTag } = useTaskTagControls(task);
  const workingDirectories = useProjectWorkingDirectories(task.project?.id ?? null);
  const newSessionPrompt = useTaskNewSessionPrompt(task.id);
  const claudeCodeSessions = useClaudeCodeSessions(task.id);
  const isClaudeCodeEnabled = useIsIntegrationEnabled("claude-code");
  const canOpenNewSession = isClaudeCodeEnabled && workingDirectories.length > 0;

  return (
    <>
      <ContextMenuSub>
        <ContextMenuSubTrigger className="gap-2.5">
          <IconArrowsLeftRight aria-hidden />
          {m.status_edit()}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent>
          <ContextMenuRadioGroup value={status} onValueChange={changeStatus}>
            <TaskStatusOptions statuses={ACTIVE_STATUSES} RadioItem={ContextMenuRadioItem} />
            <ContextMenuSeparator />
            <TaskStatusOptions statuses={ARCHIVED_STATUSES} RadioItem={ContextMenuRadioItem} />
          </ContextMenuRadioGroup>
        </ContextMenuSubContent>
      </ContextMenuSub>
      <ContextMenuSub>
        <ContextMenuSubTrigger className="gap-2.5">
          <IconFolders aria-hidden />
          {m.project_edit()}
        </ContextMenuSubTrigger>
        <ContextMenuSubContent className="max-w-72">
          <ContextMenuRadioGroup value={projectValue} onValueChange={changeProject}>
            <TaskProjectOptions
              projects={projects}
              RadioItem={ContextMenuRadioItem}
              Separator={ContextMenuSeparator}
            />
          </ContextMenuRadioGroup>
        </ContextMenuSubContent>
      </ContextMenuSub>
      {tags.length > 0 && (
        <ContextMenuSub>
          <ContextMenuSubTrigger className="gap-2.5">
            <TagIcon />
            {m.tags_edit()}
          </ContextMenuSubTrigger>
          <ContextMenuSubContent className="max-w-72">
            {tags.map((tag) => (
              <ContextMenuCheckboxItem
                key={tag.id}
                checked={isTagAssigned(tag.id)}
                onCheckedChange={() => toggleTag(tag.id)}
                onSelect={keepMenuOpenOnSelect}
              >
                <span className="min-w-0 truncate">{tag.name}</span>
              </ContextMenuCheckboxItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
      )}
      <TaskParentTaskMenuItems
        task={task}
        MenuItem={AlignedContextMenuItem}
        onChoose={onParentTaskChoose}
      />
      {(canOpenNewSession || claudeCodeSessions.length > 0) && (
        <>
          <ContextMenuSeparator />
          {canOpenNewSession && (
            <WorkingDirectoryContextMenuItems
              workingDirectories={workingDirectories}
              claudePrompt={newSessionPrompt}
            />
          )}
          <ResumeSessionMenuItem sessions={claudeCodeSessions} />
        </>
      )}
      <ContextMenuSeparator />
      <ContextMenuItem variant="destructive" onSelect={onDelete}>
        <IconTrash aria-hidden />
        {m.action_delete()}
      </ContextMenuItem>
    </>
  );
}

// A menu of its own costs a row more than everything else it renders: the rows that `children`
// holds share this one, which shows the task it was opened on.
export function TaskContextMenu({
  targetTask,
  onOpenChange,
  children,
}: {
  targetTask: MenuTask | undefined;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
}) {
  // What a dialog is opened for outlives the menu and its target: the dialog keeps it while it closes.
  const [taskToDelete, setTaskToDelete] = useState<MenuTask>();
  const [isConfirmingDeletion, setIsConfirmingDeletion] = useState(false);
  const [taskToAttach, setTaskToAttach] = useState<MenuTask>();
  const [isChoosingParentTask, setIsChoosingParentTask] = useState(false);
  const [subtaskProjectChange, setSubtaskProjectChange] = useState<SubtaskProjectChange>();
  const [isConfirmingProjectChange, setIsConfirmingProjectChange] = useState(false);

  function confirmDeletion(task: MenuTask) {
    setTaskToDelete(task);
    setIsConfirmingDeletion(true);
  }

  function chooseParentTask(task: MenuTask) {
    setTaskToAttach(task);
    setIsChoosingParentTask(true);
  }

  function confirmProjectChange(projectChange: SubtaskProjectChange) {
    setSubtaskProjectChange(projectChange);
    setIsConfirmingProjectChange(true);
  }

  return (
    <>
      <ContextMenu onOpenChange={onOpenChange}>
        <ContextMenuTrigger asChild>{children}</ContextMenuTrigger>
        <ContextMenuContent className="max-w-72">
          {targetTask !== undefined && (
            <TaskMenuItems
              task={targetTask}
              onSubtaskProjectChange={confirmProjectChange}
              onParentTaskChoose={() => chooseParentTask(targetTask)}
              onDelete={() => confirmDeletion(targetTask)}
            />
          )}
        </ContextMenuContent>
      </ContextMenu>
      {taskToAttach !== undefined && (
        <TaskParentTaskDialog
          task={taskToAttach}
          open={isChoosingParentTask}
          onOpenChange={setIsChoosingParentTask}
        />
      )}
      {subtaskProjectChange !== undefined && (
        <SubtaskProjectChangeDialog
          projectChange={subtaskProjectChange}
          open={isConfirmingProjectChange}
          onOpenChange={setIsConfirmingProjectChange}
        />
      )}
      {taskToDelete !== undefined && (
        <TaskDeleteDialog
          task={taskToDelete}
          open={isConfirmingDeletion}
          onOpenChange={setIsConfirmingDeletion}
        />
      )}
    </>
  );
}
