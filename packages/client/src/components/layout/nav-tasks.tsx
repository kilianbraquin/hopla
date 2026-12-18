import { Link, matchPath, useLocation } from "react-router";
import { SidebarMenuButton, SidebarMenuItem, useSidebar } from "@/components/ui/sidebar";
import { TASKS_PAGE } from "@/lib/tasks-page";

const TASKS_URL = `/${TASKS_PAGE.section}`;

export function NavTasks() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={TASKS_PAGE.title}
        isActive={matchPath(TASKS_URL, pathname) !== null}
      >
        <Link to={TASKS_URL} onClick={() => setOpenMobile(false)}>
          {TASKS_PAGE.icon}
          <span>{TASKS_PAGE.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
