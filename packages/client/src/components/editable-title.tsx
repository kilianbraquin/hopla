import { cn } from "cn";
import type { ReactNode } from "react";
import { WrappingTextField } from "@/components/wrapping-text-field";
import { useDraft } from "@/lib/draft";

// Makes the field and the copy of its text wrap at the same words.
const FIELD_AND_COPY_CLASS_NAME = "min-w-0 pr-8 [grid-area:1/1]";

export function EditableTitle({
  title,
  label,
  menu,
  onSave,
}: {
  title: string;
  label: string;
  menu?: ReactNode;
  onSave: (title: string) => void;
}) {
  const { text, changeDraft, saveDraft, discardDraft } = useDraft(title, (newTitle) => {
    if (newTitle !== "") {
      onSave(newTitle);
    }
  });

  return (
    <div className="grid w-fit min-w-0">
      <WrappingTextField
        className={cn(FIELD_AND_COPY_CLASS_NAME, "h-full")}
        label={label}
        value={text}
        onChange={changeDraft}
        onBlur={saveDraft}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            event.currentTarget.blur();
          }
          if (event.key === "Escape") {
            discardDraft();
            event.currentTarget.blur();
          }
        }}
      />
      {/* Nothing can follow the last word of a field: an invisible copy of its text places the menu.
          The menu takes no width and stands in the right padding, so that it never wraps alone. */}
      <div
        className={cn(
          FIELD_AND_COPY_CLASS_NAME,
          "pointer-events-none wrap-anywhere whitespace-pre-wrap",
        )}
      >
        <span className="invisible">{text}</span>
        <span className="pointer-events-auto relative inline-block size-0 align-middle">
          <span className="absolute top-0 left-2 flex -translate-y-1/2">{menu}</span>
        </span>
      </div>
    </div>
  );
}
