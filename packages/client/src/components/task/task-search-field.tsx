import { IconSearch, IconX } from "@tabler/icons-react";
import { cn } from "cn";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@/components/ui/input-group";
import { m } from "@/paraglide/messages.js";

const TYPING_PAUSE_IN_MILLISECONDS = 200;

export function TaskSearchField({
  query,
  onQueryChange,
  className,
}: {
  query: string;
  onQueryChange: (query: string) => void;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [typedQuery, setTypedQuery] = useState<string | null>(null);

  if (typedQuery === query) {
    setTypedQuery(null);
  }

  // The query is held by the address, and Safari throws once the address changes too often in a few seconds.
  // Every render starts the pause again, so that a typed query that a click dropped from the address is reported again.
  useEffect(() => {
    if (typedQuery === null) {
      return;
    }
    const typingPause = setTimeout(() => onQueryChange(typedQuery), TYPING_PAUSE_IN_MILLISECONDS);
    return () => clearTimeout(typingPause);
  });

  const shownQuery = typedQuery ?? query;

  function clearQuery() {
    setTypedQuery("");
    onQueryChange("");
    inputRef.current?.focus();
  }

  function clearQueryOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape" && shownQuery !== "") {
      event.preventDefault();
      clearQuery();
    }
  }

  return (
    <InputGroup className={cn("h-8", className)}>
      <InputGroupAddon>
        <IconSearch aria-hidden />
      </InputGroupAddon>
      <InputGroupInput
        ref={inputRef}
        type="search"
        value={shownQuery}
        onChange={(event) => setTypedQuery(event.target.value)}
        onKeyDown={clearQueryOnEscape}
        placeholder={m.task_list_search()}
        aria-label={m.task_list_search()}
        autoComplete="off"
        spellCheck={false}
        className="h-full text-ellipsis [&::-webkit-search-cancel-button]:hidden"
      />
      {shownQuery !== "" && (
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            size="icon-xs"
            aria-label={m.task_list_search_clear()}
            onClick={clearQuery}
          >
            <IconX aria-hidden />
          </InputGroupButton>
        </InputGroupAddon>
      )}
    </InputGroup>
  );
}
