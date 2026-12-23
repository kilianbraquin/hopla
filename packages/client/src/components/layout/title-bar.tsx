import { useSyncExternalStore } from "react";

function subscribeToVisualViewport(onChange: () => void) {
  const { visualViewport } = window;
  visualViewport?.addEventListener("resize", onChange);
  visualViewport?.addEventListener("scroll", onChange);
  return () => {
    visualViewport?.removeEventListener("resize", onChange);
    visualViewport?.removeEventListener("scroll", onChange);
  };
}

function getPinchZoomCounterTransform(): string | undefined {
  const { visualViewport } = window;
  if (visualViewport === null || visualViewport.scale === 1) {
    return undefined;
  }
  const { offsetLeft, offsetTop, scale } = visualViewport;
  return `translate(${offsetLeft}px, ${offsetTop}px) scale(${1 / scale})`;
}

export function TitleBar() {
  const pinchZoomCounterTransform = useSyncExternalStore(
    subscribeToVisualViewport,
    getPinchZoomCounterTransform,
  );

  return (
    <>
      {/* The window is dragged by its title bar, which nothing else is drawn in. This element is never transformed: Chromium places a drag region without counting the pinch zoom. */}
      <div className="fixed inset-x-0 top-0 h-titlebar [app-region:drag]" />
      {/* A pinch zoom enlarges and moves the page, its dialogs included, but not the buttons of the window, which the title bar must stay behind. */}
      {pinchZoomCounterTransform !== undefined && (
        <div
          style={{ transform: pinchZoomCounterTransform }}
          className="fixed inset-x-0 top-0 z-60 h-titlebar origin-top-left bg-sidebar"
        />
      )}
    </>
  );
}
