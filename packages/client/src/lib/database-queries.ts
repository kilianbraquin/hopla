import type { Query, QueryClient } from "@tanstack/react-query";

const DATABASE_QUERY_KEY_ROOTS = ["tasks", "task", "projects", "tags", "settings", "inbox"];

export function isDatabaseQuery({ queryKey }: Pick<Query, "queryKey">): boolean {
  return DATABASE_QUERY_KEY_ROOTS.some((root) => root === queryKey[0]);
}

// A change only makes stale the queries that read the database of the backend. The other ones
// ask a third party, which can take hundreds of milliseconds to answer: a change that invalidated
// them too would stay pending until the slowest of them answers.
export function invalidateDatabaseQueries(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ predicate: isDatabaseQuery });
}
