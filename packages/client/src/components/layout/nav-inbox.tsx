import { Link, matchPath, useLocation } from "react-router";
import {
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useInbox, useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";

const INBOX_URL = `/${INBOX_PAGE.section}`;

export function NavInbox() {
  const { pathname } = useLocation();
  const { setOpenMobile } = useSidebar();
  const isInboxAvailable = useIsInboxAvailable();
  const inbox = useInbox();
  const itemCount =
    inbox === undefined ? 0 : inbox.signaledTasks.length + inbox.taskSuggestions.length;

  if (!isInboxAvailable) {
    return null;
  }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        asChild
        tooltip={INBOX_PAGE.title}
        isActive={matchPath(INBOX_URL, pathname) !== null}
        className="group-has-data-[sidebar=menu-badge]/menu-item:pr-8"
      >
        <Link to={INBOX_URL} onClick={() => setOpenMobile(false)}>
          {INBOX_PAGE.icon}
          <span>{INBOX_PAGE.title}</span>
        </Link>
      </SidebarMenuButton>
      {itemCount > 0 && (
        <SidebarMenuBadge className="right-1.5 rounded-full bg-primary px-1.5 text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground">
          {itemCount}
        </SidebarMenuBadge>
      )}
    </SidebarMenuItem>
  );
}
