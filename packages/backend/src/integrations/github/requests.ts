import { isNetworkFailure } from "../network-failures.ts";
import { GITHUB_HOST } from "../../links/addresses.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;

export async function requestGithub(
  token: string,
  path: string,
  request: { method: "GET" } | { method: "POST"; body: unknown },
  fetchFromGithub: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    return await fetchFromGithub(`https://api.${GITHUB_HOST}${path}`, {
      method: request.method,
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        ...(request.method === "POST" && { "content-type": "application/json" }),
      },
      body: request.method === "POST" ? JSON.stringify(request.body) : undefined,
      signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
    });
  } catch (error) {
    if (isNetworkFailure(error)) {
      return "unreachable";
    }
    throw error;
  }
}
