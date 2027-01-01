import type { ComponentProps } from "react";
import { Popover } from "@/components/ui/popover";

export function TaskDialogPopover(props: Omit<ComponentProps<typeof Popover>, "modal">) {
  // Modal, as the dialog of a task blocks the scroll of what is outside of it, which the popover is.
  return <Popover {...props} modal />;
}
