import { IconChevronDown } from "@tabler/icons-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import { type MouseEvent, useId, useState } from "react";
import { toast } from "sonner";
import { Markdown } from "@/components/markdown";
import { updateTask } from "@/lib/api";
import { invalidateDatabaseQueries } from "@/lib/database-queries";
import { useDraft } from "@/lib/draft";
import { isCommandOrControlEnter } from "@/lib/keyboard";
import { m } from "@/paraglide/messages.js";

function isClickOnTheTextItself(event: MouseEvent<HTMLElement>): boolean {
  const isOnLinkOrButton =
    event.target instanceof Element && event.target.closest("a, button") !== null;
  const endsTextSelection = window.getSelection()?.isCollapsed === false;
  return !isOnLinkOrButton && !endsTextSelection;
}

// The keyboard reaches a link that the folded description hides.
function isBelow(element: Element, container: Element): boolean {
  return element.getBoundingClientRect().bottom > container.getBoundingClientRect().bottom;
}

function DescriptionField({
  description,
  onSave,
  onClose,
}: {
  description: string;
  onSave: (description: string) => void;
  onClose: () => void;
}) {
  const { text, changeDraft, saveDraft, discardDraft } = useDraft(description, onSave);

  return (
    <textarea
      autoFocus
      aria-label={m.description_field()}
      placeholder={m.description_add()}
      className="-mx-2 block field-sizing-content w-[calc(100%+1rem)] resize-none rounded-lg bg-muted/50 px-2 py-1 text-sm leading-6 outline-none placeholder:text-muted-foreground/70 focus-visible:ring-[3px] focus-visible:ring-ring/50"
      value={text}
      onChange={(event) => changeDraft(event.target.value)}
      onFocus={(event) => {
        const end = event.currentTarget.value.length;
        event.currentTarget.setSelectionRange(end, end);
      }}
      onBlur={() => {
        saveDraft();
        onClose();
      }}
      onKeyDown={(event) => {
        if (isCommandOrControlEnter(event)) {
          event.currentTarget.blur();
        }
        if (event.key === "Escape") {
          discardDraft();
          event.currentTarget.blur();
        }
      }}
    />
  );
}

const FOLDED_HEIGHT_IN_PIXELS = 160;
const LINE_HEIGHT_IN_PIXELS = 24;
// Folding to hide less than two lines would take as much room as it saves.
const LEAST_HIDDEN_HEIGHT_IN_PIXELS = 2 * LINE_HEIGHT_IN_PIXELS;

function useIsLongEnoughToFold() {
  const [isLongEnoughToFold, setIsLongEnoughToFold] = useState(false);

  function observeText(text: HTMLDivElement) {
    function measureText() {
      setIsLongEnoughToFold(
        text.offsetHeight >= FOLDED_HEIGHT_IN_PIXELS + LEAST_HIDDEN_HEIGHT_IN_PIXELS,
      );
    }
    // The observer calls back once the text is painted, which would show it whole before it folds.
    measureText();
    const observer = new ResizeObserver(measureText);
    observer.observe(text);
    return () => observer.disconnect();
  }

  return { isLongEnoughToFold, observeText };
}

export function TaskDescription({
  taskId,
  description: savedDescription,
  isFoldable,
}: {
  taskId: number;
  description: string | null;
  isFoldable: boolean;
}) {
  const queryClient = useQueryClient();
  const editHintId = useId();
  const [isEditing, setIsEditing] = useState(false);
  const [isUnfolded, setIsUnfolded] = useState(false);
  const { isLongEnoughToFold, observeText } = useIsLongEnoughToFold();
  const hasFoldButton = isFoldable && isLongEnoughToFold;
  const isFolded = hasFoldButton && !isUnfolded;
  const save = useMutation({
    mutationFn: (newDescription: string | null) =>
      updateTask(taskId, { description: newDescription }),
    onSuccess: () => invalidateDatabaseQueries(queryClient),
    onError: () =>
      toast.error(
        savedDescription === null ? m.description_add_failed() : m.description_edit_failed(),
      ),
  });
  const description = save.isPending ? save.variables : savedDescription;

  if (isEditing) {
    return (
      <DescriptionField
        description={description ?? ""}
        onSave={(newDescription) => save.mutate(newDescription === "" ? null : newDescription)}
        onClose={() => setIsEditing(false)}
      />
    );
  }
  if (description === null) {
    return (
      <button
        type="button"
        className="-mx-2 w-[calc(100%+1rem)] rounded-lg px-2 py-1 text-left text-sm leading-6 text-muted-foreground/70 outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onClick={() => setIsEditing(true)}
      >
        {m.description_add()}
      </button>
    );
  }
  return (
    <div>
      <div
        role="group"
        aria-label={m.description_field()}
        aria-describedby={editHintId}
        tabIndex={0}
        className="-mx-2 cursor-default rounded-lg px-2 py-1 outline-none hover:bg-muted/50 focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onClick={(event) => {
          if (isClickOnTheTextItself(event)) {
            setIsEditing(true);
          }
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && event.target === event.currentTarget) {
            setIsEditing(true);
          }
        }}
      >
        <div
          className={cn(
            isFolded && "overflow-clip mask-[linear-gradient(to_bottom,black_35%,transparent)]",
          )}
          style={{ maxHeight: isFolded ? FOLDED_HEIGHT_IN_PIXELS : undefined }}
          onFocus={(event) => {
            if (isFolded && isBelow(event.target, event.currentTarget)) {
              setIsUnfolded(true);
            }
          }}
        >
          <div ref={isFoldable ? observeText : undefined} className="flow-root">
            <Markdown>{description}</Markdown>
          </div>
        </div>
        <span id={editHintId} hidden>
          {m.description_edit_hint()}
        </span>
      </div>
      {hasFoldButton && (
        <button
          type="button"
          aria-expanded={isUnfolded}
          className="mt-1 flex w-full items-center justify-center gap-1 rounded-md py-1 text-sm text-muted-foreground outline-none hover:bg-muted/50 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          onClick={() => setIsUnfolded(!isUnfolded)}
        >
          <IconChevronDown className={cn("size-4", isUnfolded && "rotate-180")} aria-hidden />
          {isUnfolded ? m.description_fold() : m.description_unfold()}
        </button>
      )}
    </div>
  );
}
