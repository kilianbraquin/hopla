import { cn } from "cn";
import { type ReactNode, useId } from "react";

export function SettingsSurface({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={cn("divide-y divide-border/60 rounded-xl bg-card text-sm", className)}>
      {children}
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="flex min-w-0 flex-col gap-2.5">
      <div className="px-1 text-sm">
        <h2 id={titleId} className="font-medium">
          {title}
        </h2>
        {description !== undefined && <p className="text-muted-foreground">{description}</p>}
      </div>
      {children}
    </section>
  );
}

export function SettingsRow({
  icon,
  label,
  children,
}: {
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-13 items-center gap-3 px-4 py-2.5">
      <span className="shrink-0 text-muted-foreground [&>svg]:size-4">{icon}</span>
      <span className="min-w-0 flex-1">{label}</span>
      {children}
    </div>
  );
}
