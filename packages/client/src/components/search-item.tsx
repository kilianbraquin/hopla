import type { ReactNode } from "react";
import { CommandItem } from "@/components/ui/command";

const WITHOUT_OPTION_CHECK_MARK = "[&>svg:last-child]:hidden";

export function SearchItem({
  optionValue,
  icon,
  title,
  end,
  onSelect,
}: {
  optionValue: string;
  icon: ReactNode;
  title: string;
  end?: ReactNode;
  onSelect: () => void;
}) {
  return (
    <CommandItem value={optionValue} onSelect={onSelect} className={WITHOUT_OPTION_CHECK_MARK}>
      {icon}
      <span className="min-w-0 flex-1 truncate">{title}</span>
      {end}
    </CommandItem>
  );
}
