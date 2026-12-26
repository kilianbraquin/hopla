import type { FocusEvent } from "react";

// A button has the focus again once the menu it opened closes, and it keeps the one a dialog gave back
// to it: its tooltip would open then, and each time the browser window gets active.
export function keepTooltipClosedOnFocus(focusEvent: FocusEvent) {
  focusEvent.preventDefault();
}
