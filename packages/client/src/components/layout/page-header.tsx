import { cn } from "cn";
import type { ReactNode } from "react";
import { EditableTitle } from "@/components/editable-title";
import { SidebarTrigger } from "@/components/ui/sidebar";

// Without flex-1, a long title moves to a line of its own in a header that wraps.
const PAGE_TITLE_CLASS_NAME =
  "flex min-w-0 flex-1 items-center gap-3 text-2xl font-semibold [&>svg]:size-6 [&>svg]:shrink-0";

export function PageHeader({ className, children }: { className?: string; children?: ReactNode }) {
  return (
    // As tall as the tallest thing a page gives it, so that an action that shows up late does
    // not push the page down.
    <header className={cn("flex min-h-8 min-w-0 items-center gap-2", className)}>
      <SidebarTrigger className="-ml-1 md:hidden" />
      {children}
    </header>
  );
}

export function PageTitle({
  title,
  icon,
  className,
}: {
  title: string;
  icon: ReactNode;
  className?: string;
}) {
  return (
    <h1 className={cn(PAGE_TITLE_CLASS_NAME, className)}>
      <title>{title}</title>
      {icon}
      <span className="min-w-0 truncate">{title}</span>
    </h1>
  );
}

export function EditablePageTitle({
  title,
  icon,
  label,
  onSave,
}: {
  title: string;
  icon: ReactNode;
  label: string;
  onSave: (title: string) => void;
}) {
  return (
    // The padding of the field shows its surface around the title without moving it.
    <h1 className={cn(PAGE_TITLE_CLASS_NAME, "-my-1")}>
      <title>{title}</title>
      {icon}
      <EditableTitle
        title={title}
        label={label}
        className="-mx-2 w-auto min-w-0 rounded-lg px-2 py-1 hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onSave={onSave}
      />
    </h1>
  );
}

export function PageActions({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn("ml-auto flex shrink-0 items-center gap-2", className)}>{children}</div>
  );
}
