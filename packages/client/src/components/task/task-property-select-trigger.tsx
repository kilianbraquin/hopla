import { IconChevronDown } from "@tabler/icons-react";
import { cn } from "cn";
import { Select as SelectPrimitive } from "radix-ui";
import type { ComponentProps } from "react";
import {
  NO_CLOSING_ANIMATION_CLASS_NAME,
  PROPERTY_TRIGGER_CLASS_NAME,
  TaskPropertyTriggerIcon,
} from "@/components/task/task-property-trigger";

// The options start where the value does.
export const PROPERTY_SELECT_CONTENT_PROPS = {
  position: "popper",
  align: "start",
  className: cn(NO_CLOSING_ANIMATION_CLASS_NAME, "w-(--radix-select-trigger-width)"),
} as const;

// The trigger of shadcn imposes its own icon.
export function TaskPropertySelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      className={cn(
        PROPERTY_TRIGGER_CLASS_NAME,
        "text-sm *:data-[slot=select-value]:flex *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:items-center *:data-[slot=select-value]:gap-1.5 [&_svg]:shrink-0",
        className,
      )}
      {...props}
    >
      {children}
      <TaskPropertyTriggerIcon Icon={IconChevronDown} />
    </SelectPrimitive.Trigger>
  );
}
