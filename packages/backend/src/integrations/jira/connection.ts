import { z } from "zod";
import { type JiraConnection, jiraCloudIdSchema } from "../../actions/jira-connection.ts";
import { readAssignedIssues } from "./issues.ts";
import {
  isRefusal,
  type JiraCredentials,
  requestSiteWithoutCredentials,
  sendToJira,
} from "./requests.ts";

const NOT_FOUND = 404;

// The key of an issue may name a different issue on another site. A site keeps the case it was typed
// in, which names its token in the keychain, and the host of a link is always in lower case.
export function isSiteOfConnection(host: string, { site }: JiraConnection): boolean {
  return host === site.toLowerCase();
}

export type JiraConnectionStatus = "connected" | "notFound" | "refused" | "unreachable";

export async function checkConnection(
  credentials: JiraCredentials,
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraConnectionStatus> {
  const description = "the connection check";
  const response = await sendToJira(
    credentials,
    { method: "GET", path: "/rest/api/3/myself", description },
    fetchFromJira,
  );
  if (response === "unreachable") {
    return "unreachable";
  }

  if (response.ok) {
    return "connected";
  }
  if (isRefusal(response)) {
    return "refused";
  }
  // Atlassian answers for every name under atlassian.net, and with a 404 for a site that
  // does not exist.
  if (response.status === NOT_FOUND) {
    return "notFound";
  }
  throw new Error(`Jira answered ${description} with status ${response.status}`);
}

const cloudIdAnswerSchema = z.object({ cloudId: jiraCloudIdSchema });

async function readJsonBody(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) {
      return undefined;
    }
    throw error;
  }
}

type JiraCloudIdReading =
  | { status: "found"; cloudId: string }
  | { status: "notFound" | "unreachable" };

// A host that is not a site of Jira answers anything, an error or a page, and tells no cloud id.
async function readCloudId(site: string, fetchFromJira: typeof fetch): Promise<JiraCloudIdReading> {
  const response = await requestSiteWithoutCredentials(
    site,
    { method: "GET", path: "/_edge/tenant_info", description: "the reading of the cloud id" },
    fetchFromJira,
  );
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (!response.ok) {
    return { status: "notFound" };
  }
  const answer = cloudIdAnswerSchema.safeParse(await readJsonBody(response));
  return answer.success
    ? { status: "found", cloudId: answer.data.cloudId }
    : { status: "notFound" };
}

// The connection check passes with the `read:jira-user` scope alone, and the issues need
// `read:jira-work`.
async function checkConnectionAndIssueReading(
  credentials: JiraCredentials,
  fetchFromJira: typeof fetch,
): Promise<JiraConnectionStatus> {
  const connectionStatus = await checkConnection(credentials, fetchFromJira);
  if (connectionStatus !== "connected") {
    return connectionStatus;
  }
  const assignedIssuesReading = await readAssignedIssues(credentials, fetchFromJira);
  return assignedIssuesReading.status === "found" ? "connected" : assignedIssuesReading.status;
}

type JiraCredentialsWithoutCloudId = Omit<JiraCredentials, "cloudId">;

type JiraCredentialsAcceptance =
  | { status: "connected"; credentials: JiraCredentials }
  | { status: Exclude<JiraConnectionStatus, "connected"> };

// The site itself refuses a token with scopes, which Jira takes through the Atlassian API alone.
export async function findAcceptedCredentials(
  credentials: JiraCredentialsWithoutCloudId,
  fetchFromJira: typeof fetch = fetch,
): Promise<JiraCredentialsAcceptance> {
  const siteStatus = await checkConnection(credentials, fetchFromJira);
  if (siteStatus === "connected") {
    return { status: "connected", credentials };
  }
  if (siteStatus !== "refused") {
    return { status: siteStatus };
  }

  const cloudIdReading = await readCloudId(credentials.site, fetchFromJira);
  if (cloudIdReading.status !== "found") {
    return { status: cloudIdReading.status === "notFound" ? "refused" : "unreachable" };
  }
  const credentialsWithCloudId = { ...credentials, cloudId: cloudIdReading.cloudId };
  const atlassianApiStatus = await checkConnectionAndIssueReading(
    credentialsWithCloudId,
    fetchFromJira,
  );
  return atlassianApiStatus === "connected"
    ? { status: "connected", credentials: credentialsWithCloudId }
    : { status: atlassianApiStatus };
}
