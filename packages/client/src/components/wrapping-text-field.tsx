import { cn } from "cn";
import type { ComponentProps } from "react";

function replaceLineBreaksWithSpaces(text: string): string {
  return text.replace(/\s*\n\s*/g, " ");
}

export function WrappingTextField({
  label,
  value,
  onChange,
  className,
  ...fieldProps
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
} & Pick<
  ComponentProps<"textarea">,
  | "ref"
  | "className"
  | "placeholder"
  | "maxLength"
  | "autoFocus"
  | "inputMode"
  | "autoCapitalize"
  | "spellCheck"
  | "aria-invalid"
  | "onFocus"
  | "onBlur"
  | "onKeyDown"
>) {
  return (
    <textarea
      {...fieldProps}
      rows={1}
      enterKeyHint="done"
      aria-label={label}
      className={cn(
        "block field-sizing-content w-full resize-none overflow-hidden outline-none placeholder:text-muted-foreground/70",
        className,
      )}
      value={value}
      onChange={(event) => onChange(replaceLineBreaksWithSpaces(event.target.value))}
    />
  );
}
