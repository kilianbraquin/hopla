import type { z } from "zod";
import { isNetworkFailure } from "../network-failures.ts";
import { GITHUB_HOST } from "../../links/addresses.ts";

const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const UNAUTHORIZED = 401;

type GithubRequest<AnswerSchema extends z.ZodType> = {
  path: string;
  // A request with a body is sent as a POST, any other as a GET.
  body?: unknown;
  // What the request does, in the error thrown for a status it does not expect.
  description: string;
  answerSchema: AnswerSchema;
};

export type GithubAnswer<Answer> =
  | { status: "answered"; answer: Answer }
  | { status: "refused" | "unreachable" };

async function sendToGithub(
  token: string,
  path: string,
  body: unknown,
  fetchFromGithub: typeof fetch,
): Promise<Response | "unreachable"> {
  try {
    return await fetchFromGithub(`https://api.${GITHUB_HOST}${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: {
        authorization: `Bearer ${token}`,
        accept: "application/vnd.github+json",
        ...(body !== undefined && { "content-type": "application/json" }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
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
  { path, body, description, answerSchema }: GithubRequest<AnswerSchema>,
  fetchFromGithub: typeof fetch,
): Promise<GithubAnswer<z.infer<AnswerSchema>>> {
  const response = await sendToGithub(token, path, body, fetchFromGithub);
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (response.status === UNAUTHORIZED) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${description} with status ${response.status}`);
  }
  return { status: "answered", answer: answerSchema.parse(await response.json()) };
}
