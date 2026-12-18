import { expect, test } from "vitest";
import { readAssignedIssues } from "../../../src/integrations/jira/issues.ts";
import type { JiraCredentials } from "../../../src/integrations/jira/requests.ts";

const CREDENTIALS: JiraCredentials = {
  site: "acme.atlassian.net",
  email: "ada@acme.test",
  apiToken: "secret-token",
};

test.each([401, 403])("credentials the site answers with a %i are refused", async (status) => {
  const answerWithStatus: typeof fetch = async () => new Response(null, { status });

  expect(await readAssignedIssues(CREDENTIALS, answerWithStatus)).toEqual({ status: "refused" });
});

test("a site that cannot be reached is unreachable", async () => {
  const failToReach: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readAssignedIssues(CREDENTIALS, failToReach)).toEqual({ status: "unreachable" });
});

test("an answer the site gives with another status fails", async () => {
  const answerWithServerError: typeof fetch = async () => new Response(null, { status: 500 });

  await expect(readAssignedIssues(CREDENTIALS, answerWithServerError)).rejects.toThrow(
    "with status 500",
  );
});

test("readAssignedIssues asks the Atlassian API for credentials that hold a cloud id", async () => {
  const requests: Request[] = [];

  await readAssignedIssues(
    { ...CREDENTIALS, cloudId: "0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b" },
    async (input, init) => {
      requests.push(new Request(input, init));
      return Response.json({ issues: [] });
    },
  );

  expect(requests).toHaveLength(1);
  const { origin, pathname } = new URL(requests[0]?.url ?? "");
  expect(`${origin}${pathname}`).toBe(
    "https://api.atlassian.com/ex/jira/0b6f4c3e-1d2a-4e5f-8a9b-0c1d2e3f4a5b/rest/api/3/search/jql",
  );
});

test("readAssignedIssues searches the issues assigned to the account that are not done", async () => {
  const requests: Request[] = [];

  await readAssignedIssues(CREDENTIALS, async (input, init) => {
    requests.push(new Request(input, init));
    return Response.json({ issues: [] });
  });

  expect(requests).toHaveLength(1);
  const url = new URL(requests[0]?.url ?? "");
  expect(`${url.origin}${url.pathname}`).toBe("https://acme.atlassian.net/rest/api/3/search/jql");
  expect(Object.fromEntries(url.searchParams)).toEqual({
    jql: "assignee = currentUser() AND statusCategory != Done ORDER BY created ASC",
    fields: "summary",
    maxResults: "100",
  });
});

test("readAssignedIssues follows the pages of the search to its last one", async () => {
  const requestedPageTokens: (string | null)[] = [];

  const reading = await readAssignedIssues(CREDENTIALS, async (input) => {
    const pageToken = new URL(String(input)).searchParams.get("nextPageToken");
    requestedPageTokens.push(pageToken);
    return pageToken === null
      ? Response.json({
          issues: [{ key: "ACME-12", fields: { summary: "Export the invoices" } }],
          nextPageToken: "page-2",
        })
      : Response.json({
          issues: [{ key: "ACME-13", fields: { summary: "Fix the login redirect" } }],
        });
  });

  expect(requestedPageTokens).toEqual([null, "page-2"]);
  expect(reading).toEqual({
    status: "found",
    issues: [
      { key: "ACME-12", summary: "Export the invoices" },
      { key: "ACME-13", summary: "Fix the login redirect" },
    ],
  });
});
