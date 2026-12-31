import type { ReactNode, Ref } from "react";
import { Link } from "react-router";
import { SidebarMenuBadge, SidebarMenuButton, useSidebar } from "@/components/ui/sidebar";
import { m } from "@/paraglide/messages.js";

export function NavCountedEntry({
  ref,
  url,
  name,
  icon,
  activeTaskCount,
  isActive,
}: {
  ref: Ref<HTMLAnchorElement>;
  url: string;
  name: string;
  icon: ReactNode;
  activeTaskCount: number;
  isActive: boolean;
}) {
  const { setOpenMobile } = useSidebar();

  return (
    <>
      <SidebarMenuButton
        asChild
        isActive={isActive}
        className="group-has-data-[sidebar=menu-badge]/menu-item:pr-9"
      >
        <Link
          ref={ref}
          to={url}
          aria-roledescription={m.sortable_link_role()}
          onClick={() => setOpenMobile(false)}
        >
          {icon}
          <span>{name}</span>
        </Link>
      </SidebarMenuButton>
      {activeTaskCount > 0 && (
        // The counts end where the icon of the group action does, whatever their number of digits.
        <SidebarMenuBadge className="right-2 justify-end text-muted-foreground">
          {activeTaskCount}
        </SidebarMenuBadge>
      )}
    </>
  );
}
