import { and, desc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { z } from "zod";
import type { Database, Transaction } from "../database/client.ts";
import { links, taskSuggestions } from "../database/schema.ts";
import { canonicalAddressOf, jiraIssueKeyOrUrl } from "../links/addresses.ts";
import { urlSchema } from "./schemas.ts";
import { getSettings, integrationIdSchema } from "./settings.ts";

export const replaceTaskSuggestionsInput = z.strictObject({
  integrationId: integrationIdSchema,
  suggestions: z.array(z.strictObject({ url: urlSchema, title: z.string().trim().min(1) })),
});

export function replaceTaskSuggestions(
  database: Database,
  input: z.input<typeof replaceTaskSuggestionsInput>,
): void {
  const { integrationId, suggestions } = replaceTaskSuggestionsInput.parse(input);

  database.transaction((transaction) => {
    const isOfIntegration = eq(taskSuggestions.integrationId, integrationId);
    const suggestedUrls = suggestions.map((suggestion) => suggestion.url);
    transaction
      .delete(taskSuggestions)
      .where(
        suggestedUrls.length === 0
          ? isOfIntegration
          : and(isOfIntegration, notInArray(taskSuggestions.url, suggestedUrls)),
      )
      .run();

    for (const { url, title } of suggestions) {
      // A suggestion that is still made stays ignored.
      transaction
        .insert(taskSuggestions)
        .values({ url, integrationId, title, ignored: false })
        .onConflictDoUpdate({ target: taskSuggestions.url, set: { integrationId, title } })
        .run();
    }
  });
}

// Parsing the address of every link, archived tasks included, takes longer than reading them: only
// a link that contains the Jira issue key or the URL of one of them can lead to its page.
function selectLinkedCanonicalAddresses(transaction: Transaction, urls: string[]): Set<string> {
  // An empty pattern would match every link.
  if (urls.length === 0) {
    return new Set();
  }
  const anyIssueKeyOrUrl = new RegExp(
    urls.map((url) => RegExp.escape(jiraIssueKeyOrUrl(url))).join("|"),
    "i",
  );
  return new Set(
    transaction
      .select({ url: links.url })
      .from(links)
      .all()
      .filter((link) => anyIssueKeyOrUrl.test(link.url))
      .map((link) => canonicalAddressOf(link.url)),
  );
}

export function listTaskSuggestions(database: Database) {
  return database.transaction((transaction) => {
    const { enabledIntegrations } = getSettings(transaction);
    const suggestions = transaction
      .select({
        url: taskSuggestions.url,
        integrationId: taskSuggestions.integrationId,
        title: taskSuggestions.title,
      })
      .from(taskSuggestions)
      .where(
        and(
          // A disabled integration suggests nothing, even what it suggested before.
          inArray(taskSuggestions.integrationId, enabledIntegrations),
          eq(taskSuggestions.ignored, false),
        ),
      )
      // The most recently made suggestion comes first.
      .orderBy(desc(sql`${taskSuggestions}.rowid`))
      .all();
    const linkedCanonicalAddresses = selectLinkedCanonicalAddresses(
      transaction,
      suggestions.map((suggestion) => suggestion.url),
    );

    return (
      suggestions
        // A link leads to the page of a suggestion by another address than its URL too.
        .filter((suggestion) => !linkedCanonicalAddresses.has(canonicalAddressOf(suggestion.url)))
        .map((suggestion) => ({
          ...suggestion,
          integrationId: integrationIdSchema.parse(suggestion.integrationId),
        }))
    );
  });
}

const taskSuggestionUrlsInput = z.strictObject({ urls: z.array(urlSchema) });

function setIgnored(database: Database, urls: string[], ignored: boolean): void {
  if (urls.length === 0) {
    return;
  }
  database
    .update(taskSuggestions)
    .set({ ignored })
    .where(sql`${taskSuggestions.url} in (select value from json_each(${JSON.stringify(urls)}))`)
    .run();
}

export const ignoreTaskSuggestionsInput = taskSuggestionUrlsInput;

export function ignoreTaskSuggestions(
  database: Database,
  input: z.input<typeof ignoreTaskSuggestionsInput>,
): void {
  const { urls } = ignoreTaskSuggestionsInput.parse(input);
  setIgnored(database, urls, true);
}

export const restoreTaskSuggestionsInput = taskSuggestionUrlsInput;

export function restoreTaskSuggestions(
  database: Database,
  input: z.input<typeof restoreTaskSuggestionsInput>,
): void {
  const { urls } = restoreTaskSuggestionsInput.parse(input);
  setIgnored(database, urls, false);
}
