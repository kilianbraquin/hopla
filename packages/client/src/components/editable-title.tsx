import { WrappingTextField } from "@/components/wrapping-text-field";
import { useDraft } from "@/lib/draft";

export function EditableTitle({
  title,
  label,
  onSave,
  className,
}: {
  title: string;
  label: string;
  onSave: (title: string) => void;
  className?: string;
}) {
  const { text, changeDraft, saveDraft, discardDraft } = useDraft(title, (newTitle) => {
    if (newTitle !== "") {
      onSave(newTitle);
    }
  });

  return (
    <WrappingTextField
      className={className}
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
  );
}
