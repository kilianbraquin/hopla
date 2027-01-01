import { cn } from "cn";
import type { ReactNode } from "react";
import { CommandItem } from "@/components/ui/command";

const WITHOUT_OPTION_CHECK_MARK = "[&>svg:last-child]:hidden";

export function SearchItem({
  optionValue,
  start,
  title,
  titleClassName,
  isTitleWrapped = false,
  disabledReason,
  end,
  isChecked,
  onSelect,
}: {
  optionValue: string;
  start: ReactNode;
  title: string;
  titleClassName?: string;
  isTitleWrapped?: boolean;
  disabledReason?: string;
  end?: ReactNode;
  isChecked?: boolean;
  onSelect: () => void;
}) {
  return (
    <CommandItem
      value={optionValue}
      onSelect={onSelect}
      disabled={disabledReason !== undefined}
      data-checked={isChecked}
      className={cn(
        isTitleWrapped && "items-start [&>svg:last-child]:mt-0.5",
        isChecked === undefined && WITHOUT_OPTION_CHECK_MARK,
      )}
    >
      {start}
      <span className="min-w-0 flex-1">
        <span
          className={cn("block", isTitleWrapped ? "wrap-break-word" : "truncate", titleClassName)}
        >
          {title}
        </span>
        {disabledReason !== undefined && <span className="block text-xs">{disabledReason}</span>}
      </span>
      {end}
    </CommandItem>
  );
}
