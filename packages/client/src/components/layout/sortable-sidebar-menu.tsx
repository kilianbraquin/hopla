import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import type { ReactNode } from "react";
import { INTERACTIVE_ITEM_SENSORS, SortableProvider } from "@/components/sortable-provider";
import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";

type SortableItem = { id: number };

function SortableSidebarMenuItem({
  id,
  index,
  children,
}: {
  id: number;
  index: number;
  children: ReactNode;
}) {
  const { ref, isDragSource } = useSortable({
    id,
    index,
    modifiers: [RestrictToVerticalAxis],
  });
  return (
    <SidebarMenuItem
      ref={ref}
      data-dragged={isDragSource || undefined}
      // dnd-kit unsets the background of the item it drags, in a layer that wins over ours.
      className="rounded-md ring-sidebar-ring outline-hidden focus-visible:ring-2 data-dragged:bg-sidebar-accent!"
    >
      {children}
    </SidebarMenuItem>
  );
}

export function SortableSidebarMenu<Item extends SortableItem>({
  items,
  onMove,
  children: renderItem,
}: {
  items: Item[];
  onMove: (item: Item, position: number) => void;
  children: (item: Item) => ReactNode;
}) {
  return (
    <SortableProvider items={items} sensors={INTERACTIVE_ITEM_SENSORS} onMove={onMove}>
      <SidebarMenu>
        {items.map((item, index) => (
          <SortableSidebarMenuItem key={item.id} id={item.id} index={index}>
            {renderItem(item)}
          </SortableSidebarMenuItem>
        ))}
      </SidebarMenu>
    </SortableProvider>
  );
}
