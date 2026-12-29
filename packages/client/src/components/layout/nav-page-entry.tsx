import { Link, matchPath, useLocation } from "react-router";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import type { MainPage } from "@/lib/main-page";

export function NavPageEntry({
  page,
  activePathPattern = `/${page.section}`,
}: {
  page: MainPage;
  activePathPattern?: string;
}) {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={page.title}
        isActive={matchPath(activePathPattern, pathname) !== null}
      >
        <Link to={`/${page.section}`} onClick={() => setOpenMobile(false)}>
          {page.icon}
          <span>{page.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
