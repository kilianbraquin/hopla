import { isNetworkFailure } from "./network-failures.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const FORBIDDEN = 403;
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

export type ServiceRequest = {
  // What the request does, in the log and the error of an answer with a status it does not expect.
  description: string;
} & ({ method: "GET" } | { method: "POST"; body: unknown });

export function announcesReachedRateLimit({ headers }: Response): boolean {
  return headers.has("retry-after") || headers.get("x-ratelimit-remaining") === "0";
}

// GitHub answers a request over its limits with a 403, as it does for a refusal.
function isRefusedForRateLimit(response: Response): boolean {
  return (
    response.status === TOO_MANY_REQUESTS ||
    (response.status === FORBIDDEN && announcesReachedRateLimit(response))
  );
}

// A service that fails for a while is told as one out of reach: nothing in the settings fixes it.
export async function requestService(
  url: string,
  request: ServiceRequest & { headers: Record<string, string> },
  fetchFromService: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    const response = await fetchFromService(url, {
      method: request.method,
      headers: {
        ...request.headers,
        ...(request.method === "POST" && { "content-type": "application/json" }),
      },
      body: request.method === "POST" ? JSON.stringify(request.body) : undefined,
      signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
    });
    // The network can fail while the body is read: once a copy is read whole, reading the body of
    // the response no longer depends on it.
    await response.clone().arrayBuffer();
    // The log alone tells the two next failures from a service out of reach.
    const { host } = new URL(url);
    if (isRefusedForRateLimit(response)) {
      console.error(`${host} refused ${request.description} for its rate limit`);
      return "unreachable";
    }
    if (response.status >= FIRST_SERVER_ERROR_STATUS) {
      console.error(`${host} answered ${request.description} with status ${response.status}`);
      return "unreachable";
    }
    return response;
  } catch (error) {
    if (isNetworkFailure(error)) {
      return "unreachable";
    }
    throw error;
  }
}
