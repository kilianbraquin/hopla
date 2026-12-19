import type { ReactNode } from "react";
import { Link } from "react-router";
import { SETTINGS_INTEGRATIONS_URL } from "@/lib/settings-page";

export function InboxSettingsLink({ children }: { children: ReactNode }) {
  return (
    <Link
      to={SETTINGS_INTEGRATIONS_URL}
      className="rounded-sm underline underline-offset-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {children}
    </Link>
  );
}
