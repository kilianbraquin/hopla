import type { ReactNode } from "react";

export function LabelledIcon({ label, children }: { label: string; children: ReactNode }) {
  return (
    <span title={label} className="flex shrink-0 [&>svg]:size-4">
      {children}
      <span className="sr-only">{label}</span>
    </span>
  );
}
