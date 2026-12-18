import { cn } from "cn";
import type { ComponentProps } from "react";
import { SelectTrigger } from "@/components/ui/select";

// The highlight bleeds out of the cell of the property, so that its value stays aligned with
// its label.
export function TaskPropertySelectTrigger({
  className,
  ...props
}: Omit<ComponentProps<typeof SelectTrigger>, "size">) {
  return (
    <SelectTrigger
      size="sm"
      className={cn(
        "-mx-1.5 max-w-[calc(100%+(--spacing(3)))] border-transparent px-1.5 shadow-none hover:bg-muted data-[size=sm]:h-7 data-[state=open]:bg-muted dark:bg-transparent dark:hover:bg-muted [&>svg:last-child]:opacity-0 hover:[&>svg:last-child]:opacity-100 focus-visible:[&>svg:last-child]:opacity-100 data-[state=open]:[&>svg:last-child]:opacity-100",
        className,
      )}
      {...props}
    />
  );
}
