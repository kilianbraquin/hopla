import type { FocusEvent } from "react";

// A menu gives the focus back to its button when it closes, which would reopen the tooltip of that button.
export function keepTooltipClosedOnFocus(focusEvent: FocusEvent) {
  focusEvent.preventDefault();
}
