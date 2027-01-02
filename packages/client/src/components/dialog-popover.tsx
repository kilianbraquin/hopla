import type { ComponentProps } from "react";
import { Popover } from "@/components/ui/popover";

export function DialogPopover(props: Omit<ComponentProps<typeof Popover>, "modal">) {
  // Modal, as the dialog it opens from blocks the scroll of what is outside of it, which the popover is.
  return <Popover {...props} modal />;
}
