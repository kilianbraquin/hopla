import { IconPlus } from "@tabler/icons-react";
import { SidebarGroupAction, SidebarGroupLabel, useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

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
        {/* The dialog gives the focus back to the button when it closes, which would reopen the tooltip. */}
        <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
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
