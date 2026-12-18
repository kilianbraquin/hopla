import { type ComponentProps, useState } from "react";
import { flushSync } from "react-dom";
import { WrappingTextField } from "@/components/wrapping-text-field";

export function EditableTitle({
  title,
  label,
  onSave,
  onBlur,
  ...fieldProps
}: {
  title: string;
  label: string;
  onSave: (title: string) => void;
} & Pick<ComponentProps<"textarea">, "className" | "autoFocus" | "onFocus" | "onBlur">) {
  // The draft only lasts while the field has the focus, so that the polling never overwrites it.
  const [draft, setDraft] = useState<string | null>(null);

  function saveDraft() {
    if (draft === null) {
      return;
    }
    const newTitle = draft.trim();
    setDraft(null);
    if (newTitle !== "" && newTitle !== title) {
      onSave(newTitle);
    }
  }

  return (
    <WrappingTextField
      {...fieldProps}
      label={label}
      value={draft ?? title}
      onChange={setDraft}
      onBlur={(event) => {
        saveDraft();
        onBlur?.(event);
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") {
          event.preventDefault();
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
