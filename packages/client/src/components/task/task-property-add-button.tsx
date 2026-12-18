import { IconPlus } from "@tabler/icons-react";
import type { ComponentProps } from "react";

// The highlight bleeds out of the cell of the property, so that its text stays aligned with
// the values of the other properties.
export function TaskPropertyAddButton({
  children,
  ...buttonProps
}: Omit<ComponentProps<"button">, "type" | "className">) {
  return (
    <button
      type="button"
      className="-mx-1.5 flex h-7 items-center gap-1.5 rounded-md px-1.5 text-sm text-muted-foreground/70 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted data-[state=open]:text-foreground"
      {...buttonProps}
    >
      <IconPlus className="size-4" aria-hidden />
      {children}
    </button>
  );
}
