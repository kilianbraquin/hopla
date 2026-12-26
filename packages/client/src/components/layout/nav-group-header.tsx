import { IconPlus } from "@tabler/icons-react";
import { SidebarGroupAction, SidebarGroupLabel, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { keepTooltipClosedOnFocus } from "@/lib/tooltip";

export function NavGroupHeader({
  label,
  createLabel,
  onCreate,
}: {
  label: string;
  createLabel: string;
  onCreate: () => void;
}) {
  const { setOpenMobile } = useSidebar();

  function closeMobileSidebarAndCreate() {
    setOpenMobile(false);
    onCreate();
  }

  return (
    <>
      <SidebarGroupLabel>{label}</SidebarGroupLabel>
      <Tooltip>
        <TooltipTrigger asChild onFocus={keepTooltipClosedOnFocus}>
          {/* The offset centers the icon under the one of the new task button. */}
          <SidebarGroupAction
            className="right-4"
            aria-label={createLabel}
            onClick={closeMobileSidebarAndCreate}
          >
            <IconPlus aria-hidden />
          </SidebarGroupAction>
        </TooltipTrigger>
        <TooltipContent side="right">{createLabel}</TooltipContent>
      </Tooltip>
    </>
  );
}
