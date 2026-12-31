import type { ReactNode } from "react";
import { SectionHeader } from "@/components/section-header";

// A row whose change waits for the backend takes no other one.
export const PENDING_ROW_CLASS_NAME = "pointer-events-none opacity-50";

export function InboxSection({
  icon,
  title,
  action,
  children,
}: {
  icon: ReactNode;
  title: string;
  action: ReactNode;
  children: ReactNode;
}) {
  return (
    <section>
      <SectionHeader action={action}>
        {/* A logo fills its box, so it looks bigger than the icon of a project of the same size, and lower
            than the title, whose capital letters are centered half a pixel above the middle of the line. */}
        <span className="shrink-0 -translate-y-[0.5px] scale-90">{icon}</span>
        {title}
      </SectionHeader>
      {children}
    </section>
  );
}
