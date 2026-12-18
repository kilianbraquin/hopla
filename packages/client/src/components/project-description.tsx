import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { type Project, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

// The limit the backend gives a description, which the client cannot read from it.
const DESCRIPTION_MAX_LENGTH_IN_CHARACTERS = 500;
const COUNT_SHOWN_FROM_LENGTH_IN_CHARACTERS = 450;

const DESCRIPTION_CLASS_NAME =
  "-mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1 text-sm leading-6 focus-visible:ring-[3px] focus-visible:ring-ring/50";

function DescriptionField({
  description,
  onSave,
  onClose,
}: {
  description: string;
  onSave: (description: string) => void;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(description);

  return (
    <div>
      <textarea
        autoFocus
        aria-label={m.project_description()}
        placeholder={m.description_add()}
        maxLength={DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
        className={cn(
          DESCRIPTION_CLASS_NAME,
          "block field-sizing-content resize-none bg-muted/50 outline-none placeholder:text-muted-foreground/70",
        )}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onFocus={(event) => {
          const end = event.currentTarget.value.length;
          event.currentTarget.setSelectionRange(end, end);
        }}
        onBlur={() => {
          const newDescription = draft.trim();
          if (newDescription !== description) {
            onSave(newDescription);
          }
          onClose();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            // The blur must find the saved description, which it does not save again.
            flushSync(() => setDraft(description));
            event.currentTarget.blur();
          }
        }}
      />
      {draft.length >= COUNT_SHOWN_FROM_LENGTH_IN_CHARACTERS && (
        <p className="mt-1 text-right text-xs text-muted-foreground tabular-nums">
          {draft.length} / {DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
        </p>
      )}
    </div>
  );
}

export function ProjectDescription({ project }: { project: Pick<Project, "id" | "description"> }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  const save = useMutation({
    mutationFn: (newDescription: string | null) =>
      updateProject(project.id, { description: newDescription }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_update_failed()),
  });
  const description = save.isPending ? save.variables : project.description;

  if (isEditing) {
    return (
      <DescriptionField
        description={description ?? ""}
        onSave={(newDescription) => save.mutate(newDescription === "" ? null : newDescription)}
        onClose={() => setIsEditing(false)}
      />
    );
  }
  return (
    <button
      type="button"
      className={cn(
        DESCRIPTION_CLASS_NAME,
        "block truncate text-left outline-none hover:bg-muted/50",
        description === null
          ? "text-muted-foreground/70 hover:text-foreground"
          : "text-muted-foreground",
      )}
      onClick={() => setIsEditing(true)}
    >
      {description ?? m.description_add()}
    </button>
  );
}
