import { z } from "zod";
import { type JiraConnection, jiraConnectionSchema } from "../../actions/jira-connection.ts";
import { isNetworkFailure } from "../network-failures.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;

export const jiraCredentialsSchema = jiraConnectionSchema.extend({
  apiToken: z.string().min(1),
});

export type JiraCredentials = z.infer<typeof jiraCredentialsSchema>;

async function fetchBeforeDeadline(
  url: string,
  request: RequestInit,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    return await fetchFromJira(url, {
      ...request,
      signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
    });
  } catch (error) {
    if (isNetworkFailure(error)) {
      return "unreachable";
    }
    throw error;
  }
}

// The Atlassian API names a site by its cloud id.
function jiraAddressOf({ site, cloudId }: JiraConnection): string {
  return cloudId === undefined ? `https://${site}` : `https://api.atlassian.com/ex/jira/${cloudId}`;
}

async function sendToJira(
  { apiToken, ...connection }: JiraCredentials,
  path: string,
  request: { method: "GET" } | { method: "POST"; body: unknown },
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  const credentials = Buffer.from(`${connection.email}:${apiToken}`).toString("base64");
  return fetchBeforeDeadline(
    `${jiraAddressOf(connection)}${path}`,
    {
      method: request.method,
      headers: {
        authorization: `Basic ${credentials}`,
        accept: "application/json",
        ...(request.method === "POST" && { "content-type": "application/json" }),
      },
      body: request.method === "POST" ? JSON.stringify(request.body) : undefined,
    },
    fetchFromJira,
  );
}

// What a site tells to anyone is asked for without the credentials.
export async function requestSiteWithoutCredentials(
  site: string,
  path: string,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  return fetchBeforeDeadline(
    `https://${site}${path}`,
    { headers: { accept: "application/json" } },
    fetchFromJira,
  );
}

export async function requestJira(
  credentials: JiraCredentials,
  path: string,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  return sendToJira(credentials, path, { method: "GET" }, fetchFromJira);
}

export async function postToJira(
  credentials: JiraCredentials,
  path: string,
  body: unknown,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  return sendToJira(credentials, path, { method: "POST", body }, fetchFromJira);
}
