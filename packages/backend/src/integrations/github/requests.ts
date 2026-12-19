import type { z } from "zod";
import { isNetworkFailure } from "../network-failures.ts";
import { GITHUB_HOST } from "../../links/addresses.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const UNAUTHORIZED = 401;

type GithubRequest<AnswerSchema extends z.ZodType> = (
  | { method: "GET" }
  | { method: "POST"; body: unknown }
) & {
  path: string;
  // What the request does, in the error thrown for a status it does not expect.
  description: string;
  answerSchema: AnswerSchema;
};

export type GithubReading<Answer> =
  | { status: "found"; answer: Answer }
  | { status: "refused" | "unreachable" };

async function sendToGithub(
  token: string,
  request: GithubRequest<z.ZodType>,
  fetchFromGithub: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    return await fetchFromGithub(`https://api.${GITHUB_HOST}${request.path}`, {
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

export async function requestGithub<AnswerSchema extends z.ZodType>(
  token: string,
  request: GithubRequest<AnswerSchema>,
  fetchFromGithub: typeof fetch,
): Promise<GithubReading<z.infer<AnswerSchema>>> {
  const response = await sendToGithub(token, request, fetchFromGithub);
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (response.status === UNAUTHORIZED) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${request.description} with status ${response.status}`);
  }
  return { status: "found", answer: request.answerSchema.parse(await response.json()) };
}
