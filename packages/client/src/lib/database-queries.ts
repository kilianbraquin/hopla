import type { Query, QueryClient } from "@tanstack/react-query";

const DATABASE_QUERY_KEY_ROOTS = ["tasks", "task", "projects", "tags", "settings", "inbox"];

// A change only makes stale the queries that read the database of the backend. The other ones
// ask a third party, which can take hundreds of milliseconds to answer: a change that invalidated
// them too would stay pending until the slowest of them answers.
export function invalidateDatabaseQueries(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ predicate: isDatabaseQuery });
}

export function invalidateDatabaseQueriesOtherThanTask(
  queryClient: QueryClient,
  taskId: number,
): Promise<void> {
  return queryClient.invalidateQueries({
    predicate: (query) => isDatabaseQuery(query) && !isQueryOfTask(query, taskId),
  });
}

function isDatabaseQuery(query: Query): boolean {
  return DATABASE_QUERY_KEY_ROOTS.some((root) => root === query.queryKey[0]);
}

function isQueryOfTask(query: Query, taskId: number): boolean {
  return query.queryKey[0] === "task" && query.queryKey[1] === String(taskId);
}
