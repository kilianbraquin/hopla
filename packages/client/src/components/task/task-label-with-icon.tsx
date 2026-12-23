import { cn } from "cn";
import type { ReactNode } from "react";
import type { SvgIcon } from "@/lib/link-services";

// A label wraps under itself rather than being cut: a project of Jira names its own statuses,
// which can be longer than the row.
export function LabelWithIcon({
  Icon,
  iconClassName,
  label,
  className,
}: {
  Icon: SvgIcon;
  iconClassName?: string;
  label: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn("flex gap-1.5 text-xs", className)}>
      <span className="flex h-4 shrink-0 items-center">
        <Icon className={cn("size-3.5", iconClassName)} aria-hidden />
      </span>
      <span className="min-w-0 wrap-break-word">{label}</span>
    </span>
  );
}
