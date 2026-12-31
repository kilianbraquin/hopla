import { RestrictToVerticalAxis } from "@dnd-kit/abstract/modifiers";
import { useSortable } from "@dnd-kit/react/sortable";
import type { ReactNode, RefCallback } from "react";
import { SortableProvider } from "@/components/sortable-provider";
import { SidebarMenu, SidebarMenuItem } from "@/components/ui/sidebar";

type SortableItem = { id: number };

function SortableSidebarMenuItem({
  id,
  index,
  children,
}: {
  id: number;
  index: number;
  children: (handleRef: RefCallback<Element>) => ReactNode;
}) {
  const { ref, handleRef, isDragSource } = useSortable({
    id,
    index,
    modifiers: [RestrictToVerticalAxis],
  });
  return (
    <SidebarMenuItem
      ref={ref}
      data-dragged={isDragSource || undefined}
      // dnd-kit unsets the background of the item it drags, in a layer that wins over ours.
      className="rounded-md data-dragged:bg-sidebar-accent!"
    >
      {children(handleRef)}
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
  children: (item: Item, handleRef: RefCallback<Element>) => ReactNode;
}) {
  return (
    <SortableProvider items={items} onMove={onMove}>
      <SidebarMenu>
        {items.map((item, index) => (
          <SortableSidebarMenuItem key={item.id} id={item.id} index={index}>
            {(handleRef) => renderItem(item, handleRef)}
          </SortableSidebarMenuItem>
        ))}
      </SidebarMenu>
    </SortableProvider>
  );
}
