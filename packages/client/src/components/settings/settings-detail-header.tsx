import { IconChevronLeft } from "@tabler/icons-react";
import type { ReactNode } from "react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export function SettingsDetailHeader({
  backLabel,
  backUrl,
  icon,
  name,
  summary,
  children,
}: {
  backLabel: string;
  backUrl: string;
  icon: ReactNode;
  name: string;
  summary?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 text-sm">
      <Button asChild variant="ghost" size="icon-sm" className="-mr-1 -ml-2 text-muted-foreground">
        <Link to={backUrl} aria-label={backLabel} title={backLabel}>
          <IconChevronLeft aria-hidden />
        </Link>
      </Button>
      <span className="flex shrink-0 items-center [&>svg]:size-5">{icon}</span>
      <div className="min-w-0 flex-1">
        <h2 className="truncate text-base font-medium">{name}</h2>
        {summary !== undefined && <p className="text-muted-foreground">{summary}</p>}
      </div>
      {children}
    </div>
  );
}
