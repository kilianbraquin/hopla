import { PointerActivationConstraints } from "@dnd-kit/dom";
import { DragDropProvider, KeyboardSensor, PointerSensor, useDragOperation } from "@dnd-kit/react";
import { isSortable } from "@dnd-kit/react/sortable";
import { type ReactNode, useEffect, useLayoutEffect } from "react";

type SortableItem = { id: number | string };

// The default sensor starts a drag as soon as the mouse is pressed on a handle, which would
// swallow a click on a link or a button.
const InteractiveItemPointerSensor = PointerSensor.configure({
  activationConstraints: ({ pointerType }) => [
    pointerType === "touch"
      ? new PointerActivationConstraints.Delay({ value: 250, tolerance: 5 })
      : new PointerActivationConstraints.Distance({ value: 5 }),
  ],
});

// The default sensor also starts a drag with Enter, which opens an interactive element.
const InteractiveItemKeyboardSensor = KeyboardSensor.configure({
  keyboardCodes: { ...KeyboardSensor.defaults.keyboardCodes, start: ["Space"] },
});
const INTERACTIVE_ITEM_SENSORS = [InteractiveItemPointerSensor, InteractiveItemKeyboardSensor];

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

function preventDefaultOfEscape(event: KeyboardEvent) {
  if (event.key === "Escape") {
    event.preventDefault();
  }
}

// Escape puts the dragged item back: without this, it also closes the dialog that holds the list.
// Radix listens on the document, and leaves open what an event with its default prevented would close.
function DragEscapeKeyGuard() {
  const { source } = useDragOperation();
  const isDragging = source !== null;
  useEffect(() => {
    if (!isDragging) {
      return;
    }
    window.addEventListener("keydown", preventDefaultOfEscape, { capture: true });
    return () => window.removeEventListener("keydown", preventDefaultOfEscape, { capture: true });
  }, [isDragging]);
  return null;
}

export function SortableProvider<Item extends SortableItem>({
  items,
  onMove,
  children,
}: {
  items: Item[];
  onMove: (item: Item, position: number) => void;
  children: ReactNode;
}) {
  return (
    <DragDropProvider
      sensors={INTERACTIVE_ITEM_SENSORS}
      onDragEnd={({ canceled, operation: { source } }) => {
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
      <DragEscapeKeyGuard />
      {children}
    </DragDropProvider>
  );
}
