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
  menu,
  onSave,
}: {
  title: string;
  icon: ReactNode;
  label: string;
  menu: ReactNode;
  onSave: (title: string) => void;
}) {
  return (
    <h1 className={PAGE_TITLE_CLASS_NAME}>
      <title>{title}</title>
      {icon}
      <EditableTitle title={title} label={label} menu={menu} onSave={onSave} />
    </h1>
  );
}

export function PageSubtitle({ children }: { children: ReactNode }) {
  // Starts where the title does, after the icon and, in a narrow window, the button of the sidebar.
  return <div className="mb-2 ml-9 max-md:ml-18">{children}</div>;
}

export function PageActions({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("flex shrink-0 items-center gap-2", className)}>{children}</div>;
}
