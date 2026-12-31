import { cn } from "cn";
import type { ReactNode } from "react";
import { Link } from "react-router";

const TITLE_CLASS_NAME = "flex items-center gap-2 [&_svg]:size-5 [&_svg]:shrink-0";

export function SectionHeader({
  to,
  action,
  children,
}: {
  to?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="mb-2 flex items-center gap-3 border-b pb-2.5">
      <h2 className="min-w-0 flex-1 text-lg leading-6 font-semibold">
        {to === undefined ? (
          <span className={TITLE_CLASS_NAME}>{children}</span>
        ) : (
          <Link
            to={to}
            className={cn(
              TITLE_CLASS_NAME,
              "rounded-sm outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50",
            )}
          >
            {children}
          </Link>
        )}
      </h2>
      {action}
    </div>
  );
}
