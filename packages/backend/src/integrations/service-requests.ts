import { isNetworkFailure } from "./network-failures.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

export type ServiceRequest = {
  // What the request does, in the log and the error of an answer with a status it does not expect.
  description: string;
} & ({ method: "GET" } | { method: "POST"; body: unknown });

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
    if (response.status >= FIRST_SERVER_ERROR_STATUS || response.status === TOO_MANY_REQUESTS) {
      // A request that a service can never answer, or that is over its limits, is told as a service
      // out of reach too: the log alone tells them apart.
      console.error(
        `${new URL(url).host} answered ${request.description} with status ${response.status}`,
      );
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
