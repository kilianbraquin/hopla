import { cn } from "cn";
import type { ReactNode } from "react";
import { CommandItem } from "@/components/ui/command";

const WITHOUT_OPTION_CHECK_MARK = "[&>svg:last-child]:hidden";

export function SearchItem({
  optionValue,
  start,
  title,
  titleClassName,
  end,
  onSelect,
}: {
  optionValue: string;
  start: ReactNode;
  title: string;
  titleClassName?: string;
  end?: ReactNode;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={optionValue} onSelect={onSelect} className={WITHOUT_OPTION_CHECK_MARK}>
      {start}
      <span className={cn("min-w-0 flex-1 truncate", titleClassName)}>{title}</span>
      {end}
    </CommandItem>
  );
}
