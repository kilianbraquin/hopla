import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { ProjectIcon } from "@/components/project-icon";
import { Item, ItemContent, ItemDescription, ItemFooter, ItemTitle } from "@/components/ui/item";
import { type Project, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useProjects } from "@/lib/projects";
import { m } from "@/paraglide/messages.js";

// The limit the backend gives a description, which the client cannot read from it.
const DESCRIPTION_MAX_LENGTH_IN_CHARACTERS = 500;
const COUNT_SHOWN_FROM_LENGTH_IN_CHARACTERS = 450;

const DESCRIPTION_CLASS_NAME = "min-w-0 rounded-md px-1.5 py-1 text-sm";

function DescriptionField({
  description,
  onSave,
  onClose,
  onLeaveFromKeyboard,
}: {
  description: string;
  onSave: (description: string) => void;
  onClose: () => void;
  onLeaveFromKeyboard: () => void;
}) {
  const [draft, setDraft] = useState(description);

  return (
    <div className="grid min-w-0">
      <textarea
        autoFocus
        aria-label={m.project_description()}
        placeholder={m.description_add()}
        maxLength={DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
        className={cn(
          DESCRIPTION_CLASS_NAME,
          "block field-sizing-content resize-none bg-muted outline-none placeholder:text-muted-foreground/70",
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
            onLeaveFromKeyboard();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            // The blur must find the saved description, which it does not save again.
            flushSync(() => setDraft(description));
            onLeaveFromKeyboard();
            event.currentTarget.blur();
          }
        }}
      />
      {draft.length >= COUNT_SHOWN_FROM_LENGTH_IN_CHARACTERS && (
        <p className="mt-1 px-1.5 text-right text-xs text-muted-foreground tabular-nums">
          {draft.length} / {DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
        </p>
      )}
    </div>
  );
}

function ProjectDescription({ project }: { project: Pick<Project, "id" | "description"> }) {
  const queryClient = useQueryClient();
  const [isEditing, setIsEditing] = useState(false);
  // A field left from the keyboard gives its focus back to the button that takes its place, where
  // a click or a tab already moved the focus elsewhere.
  const [isFieldLeftFromKeyboard, setIsFieldLeftFromKeyboard] = useState(false);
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
        onLeaveFromKeyboard={() => setIsFieldLeftFromKeyboard(true)}
      />
    );
  }
  return (
    <button
      type="button"
      autoFocus={isFieldLeftFromKeyboard}
      className={cn(
        DESCRIPTION_CLASS_NAME,
        "text-left outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50",
        description === null
          ? "text-muted-foreground/70 hover:text-foreground"
          : "text-muted-foreground",
      )}
      onClick={() => {
        setIsFieldLeftFromKeyboard(false);
        setIsEditing(true);
      }}
    >
      <span className="line-clamp-2">{description ?? m.description_add()}</span>
    </button>
  );
}

export function ProjectDescriptions() {
  const projects = useProjects();

  if (projects.length === 0) {
    return null;
  }

  return (
    <Item variant="outline" role="listitem">
      <ItemContent>
        <ItemTitle>{m.settings_project_descriptions()}</ItemTitle>
        <ItemDescription>{m.settings_project_descriptions_description()}</ItemDescription>
      </ItemContent>
      <ItemFooter
        role="group"
        aria-label={m.settings_project_descriptions()}
        className="flex-col items-stretch gap-2.5 border-t pt-3.5"
      >
        {projects.map((project) => (
          <div
            key={project.id}
            role="group"
            aria-label={project.name}
            className="-mx-1.5 grid min-w-0"
          >
            <span className="flex min-w-0 items-center gap-2 px-1.5 py-0.5 [&>svg]:size-4 [&>svg]:shrink-0">
              <ProjectIcon project={project} />
              <span className="min-w-0 truncate font-medium">{project.name}</span>
            </span>
            <div className="ml-6 grid min-w-0">
              <ProjectDescription project={project} />
            </div>
          </div>
        ))}
      </ItemFooter>
    </Item>
  );
}
