import { useMutation, useQueryClient } from "@tanstack/react-query";
import { type MouseEvent, useId, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { Markdown } from "@/components/markdown";
import { updateTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

function isClickOnTheTextItself(event: MouseEvent<HTMLElement>): boolean {
  const isOnLinkOrButton =
    event.target instanceof Element && event.target.closest("a, button") !== null;
  const endsTextSelection = window.getSelection()?.isCollapsed === false;
  return !isOnLinkOrButton && !endsTextSelection;
}

function DescriptionField({
  description,
  onSave,
  onClose,
}: {
  description: string;
  onSave: (description: string) => void;
  onClose: () => void;
}) {
  // Until something is typed, the field shows the saved description, which the polling keeps up
  // to date, and leaving it saves nothing.
  const [draft, setDraft] = useState<string | null>(null);

  function saveDraft() {
    if (draft === null) {
      return;
    }
    const newDescription = draft.trim();
    if (newDescription !== description) {
      onSave(newDescription);
    }
  }

  return (
    <textarea
      autoFocus
      aria-label={m.description_field()}
      placeholder={m.description_add()}
      className="-mx-2 block field-sizing-content w-[calc(100%+1rem)] resize-none rounded-lg bg-muted/50 px-2 py-1 text-sm leading-6 outline-none placeholder:text-muted-foreground/70 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      value={draft ?? description}
      onChange={(event) => setDraft(event.target.value)}
      onFocus={(event) => {
        const end = event.currentTarget.value.length;
        event.currentTarget.setSelectionRange(end, end);
      }}
      onBlur={() => {
        saveDraft();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          // The blur must find no draft left to save.
          flushSync(() => setDraft(null));
          event.currentTarget.blur();
        }
      }}
    />
  );
}

export function TaskDescription({
  taskId,
  description: savedDescription,
}: {
  taskId: number;
  description: string | null;
}) {
  const queryClient = useQueryClient();
  const editHintId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const save = useMutation({
    mutationFn: (newDescription: string | null) =>
      updateTask(taskId, { description: newDescription }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () =>
      toast.error(
        savedDescription === null ? m.description_add_failed() : m.description_edit_failed(),
      ),
  });
  const description = save.isPending ? save.variables : savedDescription;

  if (isEditing) {
    return (
      <DescriptionField
        description={description ?? ""}
        onSave={(newDescription) => save.mutate(newDescription === "" ? null : newDescription)}
        onClose={() => setIsEditing(false)}
      />
    );
  }
  if (description === null) {
    return (
      <button
        type="button"
        className="-mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1 text-left text-sm leading-6 text-muted-foreground/70 outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onClick={() => setIsEditing(true)}
      >
        {m.description_add()}
      </button>
    );
  }
  return (
    <div
      role="group"
      aria-label={m.description_field()}
      aria-describedby={editHintId}
      tabIndex={0}
      className="-mx-2 cursor-default rounded-lg px-2 py-1 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      onClick={(event) => {
        if (isClickOnTheTextItself(event)) {
          setIsEditing(true);
        }
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter" && event.target === event.currentTarget) {
          setIsEditing(true);
        }
      }}
    >
      <Markdown>{description}</Markdown>
      <span id={editHintId} hidden>
        {m.description_edit_hint()}
      </span>
    </div>
  );
}
