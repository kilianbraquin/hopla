import { type CSSProperties, type ReactNode, useId } from "react";

export function TaskWaitingForCard({
  title,
  style,
  children,
}: {
  title: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const headingId = useId();
  return (
    <section
      aria-labelledby={headingId}
      className="rounded-xl border bg-card px-4 py-3 [--background-behind-task-rows:var(--card)]"
      style={style}
    >
      <h2 id={headingId} className="mb-1 text-sm font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
}
