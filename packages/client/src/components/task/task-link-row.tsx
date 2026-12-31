import { cn } from "cn";
import type { ComponentProps, ReactNode } from "react";

// Shared with the field of a link, so that a row keeps its place while its link is edited.
export const LINK_ROW_CLASS_NAME = "flex gap-2.5 px-4 py-2.5 text-sm";
export const LINK_ROW_ICON_CLASS_NAME = "flex h-5 shrink-0 items-center [&>svg]:size-4";

export function LinkRow({
  url,
  icon,
  className,
  children,
  ...anchorProps
}: { url: string; icon: ReactNode } & ComponentProps<"a">) {
  return (
    <a
      {...anchorProps}
      href={url}
      target="_blank"
      rel="noreferrer"
      className={cn(
        LINK_ROW_CLASS_NAME,
        // The list cuts what leaves its rounded corners, which would hide a ring around the row.
        "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset",
        className,
      )}
    >
      <span className={LINK_ROW_ICON_CLASS_NAME}>{icon}</span>
      {/* On a touch screen, the first line leaves room for the button of the menu, always shown. */}
      <span className="flex min-w-0 flex-1 flex-col gap-1 pointer-coarse:*:first:pr-6">
        {children}
      </span>
    </a>
  );
}
