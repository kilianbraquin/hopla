import { IconCopy } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import {
  DialogContentWithCloseButton,
  DialogHeaderBesideCloseButton,
} from "@/components/dialog-with-close-button";
import { copyText } from "@/components/copyable-code";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogFooter } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { type Project, updateProject } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { focusOpenedDialog } from "@/lib/dialog-focus";
import { isCommandOrControlEnter } from "@/lib/keyboard";
import { m } from "@/paraglide/messages.js";

// The limit the backend gives a description, which the client cannot read from it.
const DESCRIPTION_MAX_LENGTH_IN_CHARACTERS = 500;
const CHARACTER_COUNT_THRESHOLD_IN_CHARACTERS = 450;

function ProjectDescriptionForm({
  savedDescription,
  save,
  onSaved,
}: {
  savedDescription: string;
  save: (description: string) => Promise<unknown>;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  // Nothing until the user types: the field shows what an agent writes while the dialog is open.
  const [draft, setDraft] = useState<string | null>(null);
  const description = draft ?? savedDescription;
  const saving = useMutation({
    mutationFn: save,
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () => toast.error(m.project_update_failed()),
  });
  const trimmedDescription = description.trim();
  const canSave = trimmedDescription !== savedDescription && !saving.isPending;

  return (
    <form
      className="grid min-w-0 gap-4"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) {
          // Not called once the closed dialog is unmounted, unlike the callbacks of the mutation itself.
          saving.mutate(trimmedDescription, { onSuccess: onSaved });
        }
      }}
    >
      <DialogHeaderBesideCloseButton
        title={m.project_description()}
        explanation={m.project_description_explanation()}
      />
      <div className="grid min-w-0 gap-1">
        <Textarea
          autoFocus
          aria-label={m.project_description()}
          maxLength={DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
          className="min-h-24 resize-none"
          value={description}
          onChange={(event) => setDraft(event.target.value)}
          onFocus={(event) => {
            const end = event.currentTarget.value.length;
            event.currentTarget.setSelectionRange(end, end);
          }}
          onKeyDown={(event) => {
            if (isCommandOrControlEnter(event)) {
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        {description.length >= CHARACTER_COUNT_THRESHOLD_IN_CHARACTERS && (
          <p className="text-right text-xs text-muted-foreground tabular-nums">
            {description.length} / {DESCRIPTION_MAX_LENGTH_IN_CHARACTERS}
          </p>
        )}
      </div>
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {m.action_cancel()}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!canSave}>
          {m.action_save()}
        </Button>
      </DialogFooter>
    </form>
  );
}

function ProjectDescriptionAgentRequest({
  projectName,
  onWriteMyself,
}: {
  projectName: string;
  onWriteMyself: () => void;
}) {
  const message = m.project_description_request_message({ name: projectName });
  return (
    <>
      <DialogHeaderBesideCloseButton
        title={m.project_description_request_title()}
        explanation={m.project_description_request_explanation()}
      />
      <p className="rounded-lg bg-background/60 px-4 py-3.5 font-mono text-xs leading-6 wrap-anywhere">
        {message}
      </p>
      <DialogFooter className="sm:justify-between">
        <Button
          variant="ghost"
          className="text-muted-foreground sm:-ml-2.5"
          onClick={onWriteMyself}
        >
          {m.project_description_write()}
        </Button>
        <Button onClick={() => copyText(message)}>
          <IconCopy aria-hidden />
          {m.project_description_request_copy()}
        </Button>
      </DialogFooter>
    </>
  );
}

function ProjectDescriptionDialogBody({
  project,
  onSaved,
}: {
  project: Project;
  onSaved: () => void;
}) {
  // Stays shown once the description is emptied, or the request would show up while the dialog closes.
  const [isFormShown, setIsFormShown] = useState(false);
  if (project.description !== null && !isFormShown) {
    setIsFormShown(true);
  }

  if (isFormShown) {
    return (
      <ProjectDescriptionForm
        savedDescription={project.description ?? ""}
        save={(description) =>
          updateProject(project.id, { description: description === "" ? null : description })
        }
        onSaved={onSaved}
      />
    );
  }
  return (
    <ProjectDescriptionAgentRequest
      projectName={project.name}
      onWriteMyself={() => setIsFormShown(true)}
    />
  );
}

export function ProjectDescriptionDialog({
  project,
  open,
  onOpenChange,
}: {
  project: Project;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContentWithCloseButton
        // Opened from a menu, `autoFocus` comes too early: the menu still holds the focus and takes it back.
        // Radix then focuses the first field or button, which must be the field alone.
        onOpenAutoFocus={project.description === null ? focusOpenedDialog : undefined}
      >
        <ProjectDescriptionDialogBody project={project} onSaved={() => onOpenChange(false)} />
      </DialogContentWithCloseButton>
    </Dialog>
  );
}
