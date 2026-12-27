import type { FocusEvent } from "react";

// A button has the focus again once the menu it opened closes: its tooltip would open then, when the
// keyboard closed the menu.
export function keepTooltipClosedOnFocus(focusEvent: FocusEvent) {
  focusEvent.preventDefault();
}
