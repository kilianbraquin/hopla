const DIALOG_SELECTOR = ':is([role="dialog"], [role="alertdialog"])';
const ROOT_SELECTOR = "#root";
const OPEN_MENU_SELECTOR = ':is([role="menu"], [role="listbox"])[data-state="open"]';

const lastFocusedElements = new WeakMap<Element, HTMLElement>();

// A menu is rendered outside the root and the dialogs, which leaves its focus out: the menu is gone by
// the time the dialog it opened closes.
function findDialogOrRoot(element: Element): Element | null {
  return element.closest(`${DIALOG_SELECTOR}, ${ROOT_SELECTOR}`);
}

// An element that leaves takes the focus with it, to the body or to its dialog. When the effects of a
// dialog that opens run, the focus is still on what is behind it.
export function isFocusLostOrBehindDialog(): boolean {
  return document.activeElement?.matches(`body, ${DIALOG_SELECTOR}, ${ROOT_SELECTOR} *`) === true;
}

export function isDialogOpen(): boolean {
  return document.querySelector(DIALOG_SELECTOR) !== null;
}

function isAnyMenuOpen(): boolean {
  return document.querySelector(OPEN_MENU_SELECTOR) !== null;
}

function findTopmostOpenDialog(): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>(`${DIALOG_SELECTOR}[data-state="open"]`)].at(
    -1,
  );
}

function findLastFocusedElement(dialogOrRoot: HTMLElement): HTMLElement | undefined {
  const element = lastFocusedElements.get(dialogOrRoot);
  return element?.isConnected === true ? element : undefined;
}

function stopPropagation(event: Event) {
  event.stopPropagation();
}

// React hears of a focus from the event that bubbles: a tooltip would open on a button that gets it
// back, and keep the next Escape for itself.
function focusWithoutOpeningTooltip(element: HTMLElement) {
  element.addEventListener("focusin", stopPropagation);
  element.focus({ preventScroll: true });
  element.removeEventListener("focusin", stopPropagation);
}

// Radix focuses the first button of a dialog that opens, which would open its tooltip.
export function focusOpenedDialog(event: Event) {
  event.preventDefault();
  if (event.currentTarget instanceof HTMLElement) {
    event.currentTarget.focus();
  }
}

// Radix gives the focus back to the trigger of a dialog alone, and ours have none: a shortcut, a menu
// or the address opens them too.
export function restoreFocus() {
  const dialogOrRoot =
    findTopmostOpenDialog() ?? document.querySelector<HTMLElement>(ROOT_SELECTOR);
  if (dialogOrRoot !== null) {
    focusWithoutOpeningTooltip(findLastFocusedElement(dialogOrRoot) ?? dialogOrRoot);
  }
}

export function manageDialogFocus() {
  document.addEventListener("focusin", ({ target }) => {
    if (target instanceof HTMLElement) {
      const dialogOrRoot = findDialogOrRoot(target);
      if (dialogOrRoot !== null) {
        lastFocusedElements.set(dialogOrRoot, target);
      }
    }
  });

  // Giving the focus back to a field the user left would write the next shortcut in it.
  document.addEventListener("focusout", ({ target, relatedTarget }) => {
    if (target instanceof HTMLElement && relatedTarget === null) {
      const dialogOrRoot = findDialogOrRoot(target);
      if (dialogOrRoot !== null) {
        lastFocusedElements.delete(dialogOrRoot);
      }
    }
  });

  // Radix misses an element that leaves its dialog while a menu closes, or after the menu gave it the
  // focus back: Tab would go through the page behind the dialog. An open menu takes the focus of its own
  // item that leaves.
  new MutationObserver(() => {
    const isFocusOnBody = document.activeElement === document.body;
    if (isFocusOnBody && !isAnyMenuOpen() && findTopmostOpenDialog() !== undefined) {
      restoreFocus();
    }
  }).observe(document.body, { childList: true, subtree: true });
}
