import { m } from "@/paraglide/messages.js";

// Brighter than the primary color of the count of the inbox, which is too dark for a dot this
// small to stand out.
export function SignalDot() {
  return (
    <span className="size-2 shrink-0 rounded-full bg-sidebar-primary">
      <span className="sr-only">{m.label_unread()}</span>
    </span>
  );
}
