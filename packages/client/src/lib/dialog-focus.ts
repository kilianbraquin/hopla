export const DIALOG_SELECTOR = ':is([role="dialog"], [role="alertdialog"])';
const ROOT_SELECTOR = "#root";

const lastFocusedElements = new WeakMap<Element, HTMLElement>();

// The focus in a menu, which is outside the root and the dialogs, is left out: the menu is gone by the
// time the dialog it opened closes.
document.addEventListener("focusin", ({ target }) => {
  if (target instanceof HTMLElement) {
    const dialogOrRoot = target.closest(`${DIALOG_SELECTOR}, ${ROOT_SELECTOR}`);
    if (dialogOrRoot !== null) {
      lastFocusedElements.set(dialogOrRoot, target);
    }
  }
});

function findTopmostOpenDialog(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`${DIALOG_SELECTOR}[data-state="open"]`)].at(
    -1,
  );
}

function findLastFocusedElement(dialogOrRoot: HTMLElement): HTMLElement | undefined {
  const element = lastFocusedElements.get(dialogOrRoot);
  return element?.isConnected === true ? element : undefined;
}

// Radix gives the focus back to the trigger of a dialog alone, and ours have none: a shortcut, a menu
// or the address opens them too.
export function restoreFocus() {
  const dialogOrRoot =
    findTopmostOpenDialog() ?? document.querySelector<HTMLElement>(ROOT_SELECTOR);
  if (dialogOrRoot !== null) {
    const elementToFocus = findLastFocusedElement(dialogOrRoot) ?? dialogOrRoot;
    elementToFocus.focus({ preventScroll: true });
  }
}
