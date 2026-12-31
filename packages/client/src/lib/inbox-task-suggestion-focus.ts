import { useHotkey } from "@tanstack/react-hotkeys";
import { type RefCallback, useEffect, useRef, useState } from "react";
import { isNothingFocused } from "@/lib/dialog-focus";
import { useIsAnyDialogOpen } from "@/lib/foreground-dialog";

export type RowElementName = "link" | "create" | "ignore";

export type RowElementProps = { ref: RefCallback<HTMLElement>; onFocus: () => void };

type RowElementId = { url: string | undefined; elementName: RowElementName };

function keyOf({ url, elementName }: RowElementId): string {
  return `${elementName} ${url}`;
}

function findSameOrNextUrl(
  url: string | undefined,
  previousUrls: string[],
  urls: string[],
): string | undefined {
  const previousIndex = previousUrls.findIndex((previousUrl) => previousUrl === url);
  const sameOrNextUrls = previousUrls.slice(previousIndex);
  return sameOrNextUrls.find((candidate) => urls.includes(candidate)) ?? urls.at(-1);
}

// The focus stays on the same element from one row to the next, so that the same keys handle the
// suggestions one after the other.
export function useTaskSuggestionFocus(urls: string[]) {
  const listRef = useRef<HTMLDivElement>(null);
  const elementsRef = useRef(new Map<string, HTMLElement>());
  const [currentElementId, setCurrentElementId] = useState<RowElementId>({
    url: urls[0],
    elementName: "create",
  });
  const [previousUrls, setPreviousUrls] = useState(urls);

  if (urls.join() !== previousUrls.join()) {
    setPreviousUrls(urls);
    setCurrentElementId({
      url: findSameOrNextUrl(currentElementId.url, previousUrls, urls),
      elementName: currentElementId.elementName,
    });
  }

  // The row scrolls itself into view.
  function focus(rowElementId: RowElementId) {
    elementsRef.current.get(keyOf(rowElementId))?.focus({ preventScroll: true });
  }

  // A row that leaves takes the focus with it.
  useEffect(() => {
    if (isNothingFocused()) {
      focus(currentElementId);
    }
  }, [currentElementId]);

  function moveFocus(step: 1 | -1) {
    const { url, elementName } = currentElementId;
    const isCurrentElementFocused =
      document.activeElement === elementsRef.current.get(keyOf(currentElementId));
    const neighborUrl = urls[urls.findIndex((listedUrl) => listedUrl === url) + step];
    focus({ url: isCurrentElementFocused ? neighborUrl : url, elementName });
  }

  const isAnyDialogOpen = useIsAnyDialogOpen();
  // An open menu keeps its arrows.
  const arrowOptions = { enabled: !isAnyDialogOpen, ignoreDefaultPrevented: true };
  useHotkey("ArrowUp", () => moveFocus(-1), arrowOptions);
  useHotkey("ArrowDown", () => moveFocus(1), arrowOptions);
  // Radix opens the menu of a button with the down arrow, unless the list takes the key first.
  useHotkey("ArrowDown", () => moveFocus(1), { ...arrowOptions, target: listRef, capture: true });

  function getRowElementProps(rowElementId: RowElementId): RowElementProps {
    return {
      ref: (element) => {
        if (element === null) {
          elementsRef.current.delete(keyOf(rowElementId));
        } else {
          elementsRef.current.set(keyOf(rowElementId), element);
        }
      },
      onFocus: () => setCurrentElementId(rowElementId),
    };
  }

  return { listRef, currentUrl: currentElementId.url, getRowElementProps };
}
