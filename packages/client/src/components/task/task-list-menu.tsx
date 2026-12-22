import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function TaskListMenu({
  icon,
  label,
  isIconOnly = false,
  children,
}: {
  icon: ReactNode;
  label: string;
  isIconOnly?: boolean;
  children: ReactNode;
}) {
  return (
    <ButtonGroup className="rounded-md bg-input/30 ring-1 ring-border ring-inset">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            title={isIconOnly ? label : undefined}
            className="gap-1.5 px-2.5"
          >
            {icon}
            <span className={isIconOnly ? "sr-only" : "@max-xl:sr-only"}>{label}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-auto">
          {children}
        </DropdownMenuContent>
      </DropdownMenu>
    </ButtonGroup>
  );
}
