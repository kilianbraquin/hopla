import { and, inArray, sql, type Column, type SQL } from "drizzle-orm";
import { ACTIVE_TASK_STATUSES, FINAL_TASK_STATUSES, tasks } from "../database/schema.ts";

// SQLite reads the index of the statuses for an `in`, and the whole table for a `not in`.
export const isTaskActive = inArray(tasks.status, [...ACTIVE_TASK_STATUSES]);

// Nearly every task is archived, so the index of the statuses reads them all before a sorting: the
// unary plus keeps SQLite from using it, and the Archive page reads them in the order of its index.
export const isTaskArchived = inArray(sql`+${tasks.status}`, [...FINAL_TASK_STATUSES]);

export function containsText(column: Column, text: string): SQL {
  return sql`instr(sort_key(${column}), sort_key(${text})) > 0`;
}

export function matchesEveryWord(
  query: string,
  matchesWord: (word: string) => SQL | undefined,
): SQL | undefined {
  return and(...query.split(/\s+/).map(matchesWord));
}

// Both are decoded, so that a part of an address is found as it is shown and as it is copied.
export function containsUrlPart(urlColumn: Column, urlPart: string): SQL {
  return sql`instr(sort_key(decode_url(${urlColumn})), sort_key(decode_url(${urlPart}))) > 0`;
}

export function inJsonArray(column: Column, values: (number | string)[]): SQL {
  return sql`${column} in (select value from json_each(${JSON.stringify(values)}))`;
}
