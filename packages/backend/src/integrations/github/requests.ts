import type { z } from "zod";
import { GITHUB_HOST } from "../../links/addresses.ts";
import {
  announcesReachedRateLimit,
  requestService,
  type ServiceRequest,
} from "../service-requests.ts";

const UNAUTHORIZED = 401;

type GithubRequest<AnswerSchema extends z.ZodType> = ServiceRequest & {
  path: string;
  answerSchema: AnswerSchema;
};

export type GithubReading<Answer> =
  | { status: "found"; answer: Answer }
  | { status: "refused" | "unreachable" };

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
  if (!response.ok) {
    throw new Error(`GitHub answered ${request.description} with status ${response.status}`);
  }

  const answerParsing = request.answerSchema.safeParse(await response.json());
  if (answerParsing.success) {
    return { status: "found", answer: answerParsing.data };
  }
  // GitHub answers a GraphQL request over its limits with a 200 without data. The last request
  // before the limit announces it too, with the answer it asked for.
  if (announcesReachedRateLimit(response)) {
    console.error(`GitHub refused ${request.description} for its rate limit`);
    return { status: "unreachable" };
  }
  throw answerParsing.error;
}
