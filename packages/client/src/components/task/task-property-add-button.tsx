import { IconPlus } from "@tabler/icons-react";
import { cn } from "cn";
import type { ComponentProps } from "react";

// The highlight bleeds out of the cell of the property, so that its text stays aligned with
// the values of the other properties. Shared with the field that takes the place of the button, so
// that the icon and the text stay where they are.
export const PROPERTY_ADD_BUTTON_SPACING_CLASS_NAME = "-mx-1.5 gap-1.5 rounded-md px-1.5";

export function TaskPropertyAddButton({
  children,
  ...buttonProps
}: Omit<ComponentProps<"button">, "type" | "className">) {
  return (
    <button
      type="button"
      className={cn(
        PROPERTY_ADD_BUTTON_SPACING_CLASS_NAME,
        "flex h-7 items-center text-sm text-muted-foreground/70 outline-none hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-muted data-[state=open]:text-foreground",
      )}
      {...buttonProps}
    >
      <IconPlus className="size-4" aria-hidden />
      {children}
    </button>
  );
}
