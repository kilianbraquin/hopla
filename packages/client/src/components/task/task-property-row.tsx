import type { ReactNode } from "react";

export function TaskPropertyRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] items-start px-4">
      <div className="flex h-8 items-center text-sm text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
