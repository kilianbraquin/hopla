export const DIALOG_SELECTOR = ':is([role="dialog"], [role="alertdialog"])';
const PAGE_SELECTOR = "#root";

const lastFocusedElements = new WeakMap<Element, HTMLElement>();

// The focus in a menu, which is outside the page and the dialogs, is left out: the menu is gone by the
// time the dialog it opened closes.
document.addEventListener("focusin", ({ target }) => {
  if (target instanceof HTMLElement) {
    const dialogOrPage = target.closest(`${DIALOG_SELECTOR}, ${PAGE_SELECTOR}`);
    if (dialogOrPage !== null) {
      lastFocusedElements.set(dialogOrPage, target);
    }
  }
});

function findTopmostOpenDialog(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`${DIALOG_SELECTOR}[data-state="open"]`)].at(
    -1,
  );
}

function findLastFocusedElement(dialogOrPage: Element | null): HTMLElement | undefined {
  const element = dialogOrPage === null ? undefined : lastFocusedElements.get(dialogOrPage);
  return element?.isConnected === true ? element : undefined;
}

// Radix gives the focus back to the trigger of a dialog alone, and ours have none: a shortcut, a menu
// or the address opens them too.
export function restoreFocus() {
  const openDialog = findTopmostOpenDialog();
  const elementToFocus =
    openDialog === undefined
      ? findLastFocusedElement(document.querySelector(PAGE_SELECTOR))
      : (findLastFocusedElement(openDialog) ?? openDialog);
  elementToFocus?.focus({ preventScroll: true });
}
