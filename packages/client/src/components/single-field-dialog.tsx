import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { restoreFocus } from "@/lib/dialog-focus";
import { m } from "@/paraglide/messages.js";

type SingleFieldFormProps = {
  heading: string;
  fieldLabel: string;
  placeholder?: string;
  submitLabel: string;
  isValid: (value: string) => boolean;
  save: (value: string) => Promise<number>;
  onSaved: (createdId: number) => void;
  describeFailure: (error: Error) => string;
};

function SingleFieldForm({
  heading,
  fieldLabel,
  placeholder,
  submitLabel,
  isValid,
  save,
  describeFailure,
  onSaved,
}: SingleFieldFormProps) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState("");
  const saving = useMutation({
    mutationFn: save,
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: (error) => toast.error(describeFailure(error)),
  });
  const trimmedValue = value.trim();
  const canSave = isValid(trimmedValue) && !saving.isPending;
  return (
    <form
      className="grid gap-6"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (canSave) {
          // Not called once the closed dialog is unmounted, unlike the callbacks of the mutation itself.
          saving.mutate(trimmedValue, { onSuccess: onSaved });
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{heading}</DialogTitle>
      </DialogHeader>
      <Input
        autoComplete="off"
        aria-label={fieldLabel}
        placeholder={placeholder}
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <DialogFooter>
        <DialogClose asChild>
          <Button type="button" variant="outline">
            {m.action_cancel()}
          </Button>
        </DialogClose>
        <Button type="submit" disabled={!canSave}>
          {submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function SingleFieldDialog({
  open,
  onOpenChange,
  onSaved,
  ...form
}: SingleFieldFormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  function closeAndReport(createdId: number) {
    onOpenChange(false);
    onSaved(createdId);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        onCloseAutoFocus={restoreFocus}
      >
        <SingleFieldForm {...form} onSaved={closeAndReport} />
      </DialogContent>
    </Dialog>
  );
}
