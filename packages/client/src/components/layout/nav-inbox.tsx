import { NavPageEntry } from "@/components/layout/nav-page-entry";
import { SidebarMenuBadge } from "@/components/ui/sidebar";
import { useInbox, useIsInboxAvailable } from "@/lib/inbox";
import { INBOX_PAGE } from "@/lib/inbox-page";

export function NavInbox() {
  const isInboxAvailable = useIsInboxAvailable();
  const inbox = useInbox();
  const taskSuggestionCount = inbox === undefined ? 0 : inbox.taskSuggestions.length;

  if (!isInboxAvailable) {
    return null;
  }

  return (
    <NavPageEntry page={INBOX_PAGE}>
      {taskSuggestionCount > 0 && (
        <SidebarMenuBadge className="right-1.5 rounded-full bg-primary px-1.5 text-primary-foreground peer-hover/menu-button:text-primary-foreground peer-data-active/menu-button:text-primary-foreground">
          {taskSuggestionCount}
        </SidebarMenuBadge>
      )}
    </NavPageEntry>
  );
}
