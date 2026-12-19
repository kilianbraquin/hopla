import { z } from "zod";
import { GITHUB_HOST } from "../../links/addresses.ts";
import { requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

const userAnswerSchema = z.object({ login: z.string() });

export type GithubConnection =
  | { status: "connected"; host: string; login: string }
  | { status: "cliMissing" | "signedOut" | "refused" | "unreachable" };

export async function checkConnection(
  readToken: typeof readGhToken = readGhToken,
  fetchFromGithub: typeof fetch = fetch,
): Promise<GithubConnection> {
  const tokenReading = await readToken();
  if (tokenReading.status !== "found") {
    return { status: tokenReading.status };
  }

  const userReading = await requestGithub(
    tokenReading.token,
    {
      method: "GET",
      path: "/user",
      description: "the connection check",
      answerSchema: userAnswerSchema,
    },
    fetchFromGithub,
  );
  if (userReading.status !== "found") {
    return userReading;
  }
  return { status: "connected", host: GITHUB_HOST, login: userReading.answer.login };
}
