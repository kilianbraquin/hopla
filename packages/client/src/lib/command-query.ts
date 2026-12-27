import { useRef, useState } from "react";

export function useCommandQuery() {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const trimmedQuery = query.trim();

  // When the query changes, cmdk scrolls to the option that was selected before, if the new results still hold it.
  // An option named after the query is no longer that option, which leaves the list at the top it is scrolled back to.
  function nameOption(optionId: string): string {
    return `${trimmedQuery}:${optionId}`;
  }

  function changeQuery(changedQuery: string) {
    setQuery(changedQuery);
    listRef.current?.scrollTo({ top: 0 });
  }

  return { query, trimmedQuery, changeQuery, nameOption, listRef };
}
