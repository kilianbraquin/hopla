import { z } from "zod";
import { type JiraConnection, jiraConnectionSchema } from "../../actions/jira-connection.ts";
import { requestService, type ServiceRequest } from "../service-requests.ts";

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

export const jiraCredentialsSchema = jiraConnectionSchema.extend({
  apiToken: z.string().min(1),
});

export type JiraCredentials = z.infer<typeof jiraCredentialsSchema>;

// The Atlassian API names a site by its cloud id.
function jiraAddressOf({ site, cloudId }: JiraConnection): string {
  return cloudId === undefined ? `https://${site}` : `https://api.atlassian.com/ex/jira/${cloudId}`;
}

type JiraRequest = ServiceRequest & { path: string };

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
  return requestService(
    `${jiraAddressOf(connection)}${request.path}`,
    {
      ...request,
      headers: { authorization: `Basic ${credentials}`, accept: "application/json" },
    },
    fetchFromJira,
  );
}

// What a site tells to anyone is asked for without the credentials.
export async function requestSiteWithoutCredentials(
  site: string,
  request: JiraRequest,
  fetchFromJira: typeof fetch,
): Promise<Response | "unreachable"> {
  return requestService(
    `https://${site}${request.path}`,
    { ...request, headers: { accept: "application/json" } },
    fetchFromJira,
  );
}

export async function requestJira<AnswerSchema extends z.ZodType>(
  credentials: JiraCredentials,
  request: JiraRequest & { answerSchema: AnswerSchema },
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
