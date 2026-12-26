import type { z } from "zod";
import { GITHUB_HOST } from "../../links/addresses.ts";
import { requestService, type ServiceRequest } from "../service-requests.ts";

const UNAUTHORIZED = 401;
const FORBIDDEN = 403;

type GithubRequest<AnswerSchema extends z.ZodType> = ServiceRequest & {
  path: string;
  answerSchema: AnswerSchema;
};

export type GithubReading<Answer> =
  | { status: "found"; answer: Answer }
  | { status: "refused" | "unreachable" };

// GitHub answers a request over its limits with a 403, as it does for a refusal, or with a 200
// without data for a GraphQL request: its headers tell them apart.
function isRateLimitReached({ headers }: Response): boolean {
  return headers.has("retry-after") || headers.get("x-ratelimit-remaining") === "0";
}

function logReachedRateLimit({ description }: ServiceRequest): void {
  console.error(`GitHub refused ${description} for its rate limit`);
}

export async function requestGithub<AnswerSchema extends z.ZodType>(
  token: string,
  request: GithubRequest<AnswerSchema>,
  fetchFromGithub: typeof fetch,
): Promise<GithubReading<z.infer<AnswerSchema>>> {
  const response = await requestService(
    `https://api.${GITHUB_HOST}${request.path}`,
    {
      ...request,
      headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json" },
    },
    fetchFromGithub,
  );
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (response.status === UNAUTHORIZED) {
    return { status: "refused" };
  }
  if (response.status === FORBIDDEN && isRateLimitReached(response)) {
    logReachedRateLimit(request);
    return { status: "unreachable" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${request.description} with status ${response.status}`);
  }

  const answerParsing = request.answerSchema.safeParse(await response.json());
  if (answerParsing.success) {
    return { status: "found", answer: answerParsing.data };
  }
  // The last request before the limit announces it too, with the answer it asked for.
  if (isRateLimitReached(response)) {
    logReachedRateLimit(request);
    return { status: "unreachable" };
  }
  throw answerParsing.error;
}
