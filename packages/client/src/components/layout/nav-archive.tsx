import { Link, matchPath, useLocation } from "react-router";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { ARCHIVE_PAGE } from "@/lib/archive-page";

const ARCHIVE_URL = `/${ARCHIVE_PAGE.section}`;

export function NavArchive() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={ARCHIVE_PAGE.title}
        isActive={matchPath(ARCHIVE_URL, pathname) !== null}
      >
        <Link to={ARCHIVE_URL} onClick={() => setOpenMobile(false)}>
          {ARCHIVE_PAGE.icon}
          <span>{ARCHIVE_PAGE.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
