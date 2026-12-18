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
import { Textarea } from "@/components/ui/textarea";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { m } from "@/paraglide/messages.js";

type SingleFieldFormProps = {
  heading: string;
  fieldLabel: string;
  fieldType?: "text" | "url" | "multiline";
  placeholder?: string;
  hint?: string;
  submitLabel: string;
  initialValue?: string;
  trimsValue?: boolean;
  isValid: (value: string) => boolean;
  save: (value: string) => Promise<void>;
  describeFailure: (error: Error) => string;
};

function SingleFieldForm({
  heading,
  fieldLabel,
  fieldType = "text",
  placeholder,
  hint,
  submitLabel,
  initialValue = "",
  trimsValue = true,
  isValid,
  save,
  describeFailure,
  onSaved,
}: SingleFieldFormProps & { onSaved: () => void }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(initialValue);
  const saving = useMutation({
    mutationFn: save,
    onSuccess: async () => {
      await invalidateDatabaseQueries(queryClient);
      onSaved();
    },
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
          saving.mutate(trimsValue ? trimmedValue : value);
        }
      }}
    >
      <DialogHeader>
        <DialogTitle>{heading}</DialogTitle>
      </DialogHeader>
      <div className="grid gap-2">
        {fieldType === "multiline" ? (
          <Textarea
            aria-label={fieldLabel}
            placeholder={placeholder}
            className="max-h-64"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
        ) : (
          <Input
            type={fieldType}
            autoComplete="off"
            aria-label={fieldLabel}
            placeholder={placeholder}
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        )}
        {hint !== undefined && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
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
  ...form
}: SingleFieldFormProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} aria-describedby={undefined}>
        <SingleFieldForm {...form} onSaved={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
