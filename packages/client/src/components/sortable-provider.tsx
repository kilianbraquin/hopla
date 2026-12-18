import { PointerActivationConstraints } from "@dnd-kit/dom";
import { DragDropProvider, KeyboardSensor, PointerSensor, useDragOperation } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import { type ComponentProps, type ReactNode, useLayoutEffect } from "react";

type SortableItem = { id: number | string };

// The default sensor leaves an interactive element alone, and starts a drag when the mouse is
// held down without moving, which would swallow a slow click on a link or a button.
const InteractiveItemPointerSensor = PointerSensor.configure({
  preventActivation: () => false,
  activationConstraints: ({ pointerType }) => [
    pointerType === "touch"
      ? new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })
      : new PointerActivationConstraints.Distance({ value: 5 }),
  ],
});
export const INTERACTIVE_ITEM_SENSORS = [InteractiveItemPointerSensor, KeyboardSensor];

function keepHeight(element: HTMLElement): () => void {
  const previousMinHeight = element.style.minHeight;
  element.style.minHeight = getComputedStyle(element).height;
  return () => {
    element.style.minHeight = previousMinHeight;
  };
}

// dnd-kit takes the dragged item out of the flow and leaves a placeholder in its place. When it
// moves both in the same task, WebKit lays their parent out once without the placeholder: the
// parent is shorter by an item for that layout, which pulls a scroll position near its end back
// by as much.
function DraggedItemParentHeightKeeper() {
  const { source } = useDragOperation();
  const draggedItemParent = source?.element?.parentElement;
  useLayoutEffect(() => {
    if (!draggedItemParent) {
      return;
    }
    return keepHeight(draggedItemParent);
  }, [draggedItemParent]);
  return null;
}

export function SortableProvider<Item extends SortableItem>({
  items,
  sensors,
  onMove,
  onMovingChange,
  children,
}: {
  items: Item[];
  sensors?: ComponentProps<typeof DragDropProvider>["sensors"];
  onMove: (item: Item, position: number) => void;
  onMovingChange?: (isMoving: boolean) => void;
  children: ReactNode;
}) {
  return (
    <DragDropProvider
      sensors={sensors}
      onDragStart={() => onMovingChange?.(true)}
      onDragEnd={({ canceled, operation: { source } }) => {
        onMovingChange?.(false);
        if (canceled || !isSortable(source) || source.index === source.initialIndex) {
          return;
        }
        const movedItem = items.find((item) => item.id === source.id);
        if (movedItem !== undefined) {
          onMove(movedItem, source.index);
        }
      }}
    >
      <DraggedItemParentHeightKeeper />
      {children}
    </DragDropProvider>
  );
}
