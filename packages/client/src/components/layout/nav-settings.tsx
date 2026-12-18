import { Link, matchPath, useLocation } from "react-router";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { SETTINGS_PAGE } from "@/lib/settings-page";

const SETTINGS_URL = `/${SETTINGS_PAGE.section}`;

export function NavSettings() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={SETTINGS_PAGE.title}
        isActive={matchPath(`${SETTINGS_URL}/*`, pathname) !== null}
      >
        <Link to={SETTINGS_URL} onClick={() => setOpenMobile(false)}>
          {SETTINGS_PAGE.icon}
          <span>{SETTINGS_PAGE.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
