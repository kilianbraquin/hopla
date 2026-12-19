import { z } from "zod";
import { type JiraConnection, jiraConnectionSchema } from "../../actions/jira-connection.ts";
import { isNetworkFailure } from "../network-failures.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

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

type JiraRequest = { path: string } & ({ method: "GET" } | { method: "POST"; body: unknown });

export type JiraReading<Answer> =
  | { status: "found"; answer: Answer }
  | { status: "refused" | "unreachable" };

export function isRefusal(response: Response): boolean {
  return response.status === UNAUTHORIZED || response.status === FORBIDDEN;
}

export async function sendToJira(
  { apiToken, ...connection }: JiraCredentials,
  request: JiraRequest,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  const credentials = Buffer.from(`${connection.email}:${apiToken}`).toString("base64");
  return fetchBeforeDeadline(
    `${jiraAddressOf(connection)}${request.path}`,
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

export async function requestJira<AnswerSchema extends z.ZodType>(
  credentials: JiraCredentials,
  request: JiraRequest & {
    // What the request does, in the error thrown for a status it does not expect.
    description: string;
    answerSchema: AnswerSchema;
  },
  fetchFromJira: typeof fetch,
): Promise<JiraReading<z.infer<AnswerSchema>>> {
  const response = await sendToJira(credentials, request, fetchFromJira);
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (isRefusal(response)) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(`Jira answered ${request.description} with status ${response.status}`);
  }
  return { status: "found", answer: request.answerSchema.parse(await response.json()) };
}
