import { IconSearch } from "@tabler/icons-react";
import { HotkeyKeys } from "@/components/hotkey-keys";
import { SEARCH_HOTKEY } from "@/components/search";
import { Button } from "@/components/ui/button";
import { ButtonGroup } from "@/components/ui/button-group";
import { useSidebar } from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { m } from "@/paraglide/messages.js";

export function NavSearch({ onSearchOpen }: { onSearchOpen: () => void }) {
  const { setOpenMobile } = useSidebar();

  function openSearch() {
    setOpenMobile(false);
    onSearchOpen();
  }

  return (
    <ButtonGroup className="min-w-0 flex-1 rounded-md bg-input/30 ring-1 ring-border ring-inset">
      <Tooltip>
        {/* The dialog gives the focus back to the button when it closes, which would reopen the tooltip. */}
        <TooltipTrigger asChild onFocus={(event) => event.preventDefault()}>
          {/* The padding counts the border of the button in: the icon stands 8px from the edge, like the ones of the menu below. */}
          <Button
            variant="ghost"
            size="sm"
            className="min-w-0 flex-1 justify-start gap-2 px-[7px] font-normal text-muted-foreground"
            onClick={openSearch}
          >
            <IconSearch aria-hidden />
            <span className="truncate">{m.search_open()}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {m.search_open()}
          <HotkeyKeys hotkey={SEARCH_HOTKEY} />
        </TooltipContent>
      </Tooltip>
    </ButtonGroup>
  );
}
