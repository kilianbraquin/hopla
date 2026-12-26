import type { FocusEvent } from "react";

// A dialog or a menu gives the focus back to the button that opened it, which would reopen the tooltip
// of that button.
export function keepTooltipClosedOnFocus(focusEvent: FocusEvent) {
  focusEvent.preventDefault();
}
