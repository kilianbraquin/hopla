import { IconChevronRight } from "@tabler/icons-react";
import { cn } from "cn";
import { type ReactNode, useId } from "react";
import { Link } from "react-router";
import { Switch } from "@/components/ui/switch";

const SURFACE_CLASS_NAME = "divide-y divide-border/60 rounded-xl bg-card text-sm";

export function SettingsSurface({ children }: { children: ReactNode }) {
  return <div className={SURFACE_CLASS_NAME}>{children}</div>;
}

export function SettingsList({ children }: { children: ReactNode }) {
  return (
    <ul className={cn(SURFACE_CLASS_NAME, "*:first:rounded-t-xl *:last:rounded-b-xl")}>
      {children}
    </ul>
  );
}

export function SettingsSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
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

export function SettingsSwitchRow({
  label,
  description,
  checked,
  onCheckedChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: () => void;
}) {
  const descriptionId = useId();
  return (
    <label className="flex items-start justify-between gap-3 px-4 py-3">
      <span className="min-w-0 flex-1">
        <span className="block">{label}</span>
        {description !== undefined && (
          <span id={descriptionId} className="mt-1 block text-xs text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      <Switch
        className="mt-px"
        aria-label={label}
        aria-describedby={description === undefined ? undefined : descriptionId}
        checked={checked}
        onCheckedChange={onCheckedChange}
      />
    </label>
  );
}

export function SettingsLinkRow({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link
      to={to}
      className="flex items-center gap-3 px-4 py-3 rounded-[inherit] outline-none hover:bg-muted/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      {children}
      <IconChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}
