import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import { IconPencil, IconTrash } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { INTERACTIVE_ITEM_SENSORS, SortableProvider } from "@/components/sortable-provider";
import { StatusIcon } from "@/components/status-icon";
import { EditableTitle } from "@/components/editable-title";
import { Section, SectionAddRow } from "@/components/task/task-section";
import { WrappingTextField } from "@/components/wrapping-text-field";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Item, ItemContent, ItemMedia, ItemTitle } from "@/components/ui/item";
import {
  addSubtask,
  moveSubtask,
  removeSubtask,
  renameSubtask,
  setSubtaskChecked,
  type TaskDetails,
} from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { taskQueryOptions } from "@/lib/task-query";
import { m } from "@/paraglide/messages.js";

type Subtask = TaskDetails["subtasks"][number];

const SUBTASK_ROW_CLASS_NAME =
  "w-full flex-nowrap items-start rounded-lg border-0 px-2 py-1.5 text-left hover:bg-muted/50";

const SUBTASK_FIELD_ROW_CLASS_NAME = cn(
  SUBTASK_ROW_CLASS_NAME,
  "bg-muted/50 ring-[3px] ring-ring/50",
);

function SubtaskIcon({ checked }: { checked: boolean }) {
  return (
    <ItemMedia variant="icon" className="h-[1lh] leading-snug">
      <StatusIcon status={checked ? "DONE" : "TODO"} />
    </ItemMedia>
  );
}

function useMoveSubtask(taskId: number) {
  const queryClient = useQueryClient();
  const taskQuery = taskQueryOptions(String(taskId));
  return useMutation({
    mutationFn: ({ subtask, position }: { subtask: Subtask; position: number }) =>
      moveSubtask(subtask.id, position),
    onMutate: async ({ subtask, position }) => {
      await queryClient.cancelQueries(taskQuery);
      queryClient.setQueryData(
        taskQuery.queryKey,
        (task) =>
          task && {
            ...task,
            subtasks: task.subtasks
              .filter((candidate) => candidate.id !== subtask.id)
              .toSpliced(position, 0, subtask),
          },
      );
    },
    onError: () => toast.error(m.subtask_move_failed()),
    onSettled: () => invalidateDatabaseQueries(queryClient),
  });
}

function SubtaskItem({ subtask, index }: { subtask: Subtask; index: number }) {
  const queryClient = useQueryClient();
  const [isRenaming, setIsRenaming] = useState(false);
  const startsRenamingOnMenuClose = useRef(false);
  const { ref, isDragSource } = useSortable({
    id: subtask.id,
    index,
    modifiers: [RestrictToVerticalAxis],
    disabled: isRenaming,
  });
  const rename = useMutation({
    mutationFn: (title: string) => renameSubtask(subtask.id, title),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_rename_failed()),
  });
  const setChecked = useMutation({
    mutationFn: (checked: boolean) => setSubtaskChecked(subtask.id, checked),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_edit_failed()),
  });
  const remove = useMutation({
    mutationFn: () => removeSubtask(subtask.id),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_delete_failed()),
  });
  const checked = setChecked.isPending ? setChecked.variables : subtask.checked;
  const title = rename.isPending ? rename.variables : subtask.title;
  const titleClassName = checked && "text-muted-foreground";
  return (
    <ContextMenu>
      {/* A title being renamed keeps the menu of the browser, which pastes and corrects. */}
      <ContextMenuTrigger asChild disabled={isRenaming}>
        <div
          ref={ref}
          role="listitem"
          data-dragged={isDragSource || undefined}
          // dnd-kit unsets the background of the item it drags, in a layer that wins over ours.
          className="rounded-lg text-sm leading-snug ring-ring outline-hidden focus-visible:ring-2 data-dragged:bg-accent!"
        >
          {isRenaming ? (
            <Item size="xs" className={SUBTASK_FIELD_ROW_CLASS_NAME}>
              <SubtaskIcon checked={checked} />
              <ItemContent>
                <EditableTitle
                  title={title}
                  label={m.subtask_title_field()}
                  className={cn("text-sm leading-snug", titleClassName)}
                  autoFocus
                  onFocus={(event) => {
                    const end = event.currentTarget.value.length;
                    event.currentTarget.setSelectionRange(end, end);
                  }}
                  onBlur={() => setIsRenaming(false)}
                  onSave={(newTitle) => rename.mutate(newTitle)}
                />
              </ItemContent>
            </Item>
          ) : (
            <Item asChild size="xs" className={SUBTASK_ROW_CLASS_NAME}>
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={(event) => {
                  if (event.altKey) {
                    setIsRenaming(true);
                  } else {
                    setChecked.mutate(!checked);
                  }
                }}
              >
                <SubtaskIcon checked={checked} />
                <ItemContent>
                  <ItemTitle className={cn("line-clamp-none font-normal", titleClassName)}>
                    {title}
                  </ItemTitle>
                </ItemContent>
              </button>
            </Item>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent
        onCloseAutoFocus={(event) => {
          // A closing menu gives the focus back to what had it before, which would take it from
          // the title: the renaming waits for it.
          if (startsRenamingOnMenuClose.current) {
            startsRenamingOnMenuClose.current = false;
            event.preventDefault();
            setIsRenaming(true);
          }
        }}
      >
        <ContextMenuItem
          onSelect={() => {
            startsRenamingOnMenuClose.current = true;
          }}
        >
          <IconPencil aria-hidden />
          {m.action_edit()}
        </ContextMenuItem>
        <ContextMenuItem variant="destructive" onSelect={() => remove.mutate()}>
          <IconTrash aria-hidden />
          {m.action_delete()}
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

function NewSubtaskTitleField({
  onAdd,
  onClose,
}: {
  onAdd: (title: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState("");

  function addDraft() {
    const title = draft.trim();
    setDraft("");
    if (title !== "") {
      onAdd(title);
    }
  }

  return (
    <WrappingTextField
      autoFocus
      label={m.subtask_title_field()}
      placeholder={m.subtask_add()}
      className="text-sm leading-snug placeholder:text-muted-foreground/70"
      value={draft}
      onChange={setDraft}
      onBlur={() => {
        addDraft();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          if (draft.trim() === "") {
            event.currentTarget.blur();
          } else {
            addDraft();
          }
        }
        if (event.key === "Escape") {
          // The blur must find no draft left to add.
          flushSync(() => setDraft(""));
          event.currentTarget.blur();
        }
      }}
    />
  );
}

function PendingSubtask({ title }: { title: string }) {
  return (
    <div className="-mx-2">
      <Item size="xs" className={SUBTASK_ROW_CLASS_NAME}>
        <SubtaskIcon checked={false} />
        <ItemContent>
          <ItemTitle className="line-clamp-none font-normal">{title}</ItemTitle>
        </ItemContent>
      </Item>
    </div>
  );
}

function NewSubtask({ taskId }: { taskId: number }) {
  const queryClient = useQueryClient();
  const [isAdding, setIsAdding] = useState(false);
  const add = useMutation({
    mutationFn: (title: string) => addSubtask(taskId, title),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.subtask_add_failed()),
  });
  return (
    <>
      {add.isPending && <PendingSubtask title={add.variables} />}
      {isAdding ? (
        <div className="-mx-2">
          <Item size="xs" className={SUBTASK_FIELD_ROW_CLASS_NAME}>
            <SubtaskIcon checked={false} />
            <ItemContent>
              <NewSubtaskTitleField
                onAdd={(title) => add.mutate(title)}
                onClose={() => setIsAdding(false)}
              />
            </ItemContent>
          </Item>
        </div>
      ) : (
        <SectionAddRow label={m.subtask_add()} onClick={() => setIsAdding(true)} />
      )}
    </>
  );
}

export function Subtasks({ taskId, subtasks }: Pick<TaskDetails, "subtasks"> & { taskId: number }) {
  const moveSubtask = useMoveSubtask(taskId);
  return (
    <Section title={m.label_subtasks()}>
      {subtasks.length > 0 && (
        <SortableProvider
          items={subtasks}
          sensors={INTERACTIVE_ITEM_SENSORS}
          onMove={(subtask, position) => moveSubtask.mutate({ subtask, position })}
        >
          <div role="list" className="-mx-2">
            {subtasks.map((subtask, index) => (
              <SubtaskItem key={subtask.id} subtask={subtask} index={index} />
            ))}
          </div>
        </SortableProvider>
      )}
      <NewSubtask taskId={taskId} />
    </Section>
  );
}
