import { isNetworkFailure } from "./network-failures.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const TOO_MANY_REQUESTS = 429;
const FIRST_SERVER_ERROR_STATUS = 500;

function isTemporaryFailure({ status }: Response): boolean {
  return status === TOO_MANY_REQUESTS || status >= FIRST_SERVER_ERROR_STATUS;
}

// A service that fails for a while is told as one out of reach: nothing in the settings fixes it.
export async function requestService(
  url: string,
  request: RequestInit,
  fetchFromService: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    const response = await fetchFromService(url, {
      ...request,
      signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
    });
    // The network can fail while the body is read: once a copy is read whole, reading the body of
    // the response no longer depends on it.
    await response.clone().arrayBuffer();
    return isTemporaryFailure(response) ? "unreachable" : response;
  } catch (error) {
    if (isNetworkFailure(error)) {
      return "unreachable";
    }
    throw error;
  }
}
