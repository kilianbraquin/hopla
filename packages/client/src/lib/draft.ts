import { useEffect, useEffectEvent, useRef, useState } from "react";

// The draft is null until something is typed: the field then shows the saved text, which the
// polling keeps up to date, and leaving it saves nothing.
export function useDraft(onSave: (draft: string) => void) {
  const [draft, setDraft] = useState<string | null>(null);
  // A blur or an unmount that follows a change at once must not read the draft of the last render.
  const unsavedDraftRef = useRef<string | null>(null);

  function changeDraft(newDraft: string | null) {
    unsavedDraftRef.current = newDraft;
    setDraft(newDraft);
  }

  function saveDraft() {
    const unsavedDraft = unsavedDraftRef.current;
    if (unsavedDraft === null) {
      return;
    }
    changeDraft(null);
    onSave(unsavedDraft);
  }

  // React emits no blur for a field it removes, as when the Back button of the browser closes the
  // dialog of a task.
  const saveDraftOnUnmount = useEffectEvent(saveDraft);
  useEffect(() => () => saveDraftOnUnmount(), []);

  return { draft, changeDraft, saveDraft, discardDraft: () => changeDraft(null) };
}
