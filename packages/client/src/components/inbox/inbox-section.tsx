import type { ReactNode } from "react";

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
      <div className="sticky top-0 z-10 mb-1 flex items-center justify-between gap-3 border-b bg-background pt-4 pb-2">
        <h2 className="flex items-center gap-2 text-sm font-semibold [&>svg]:size-4">
          {icon}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}
