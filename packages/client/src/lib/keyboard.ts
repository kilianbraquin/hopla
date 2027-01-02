import type { KeyboardEvent } from "react";

export function isCommandOrControlEnter(event: KeyboardEvent): boolean {
  return event.key === "Enter" && (event.metaKey || event.ctrlKey);
}
