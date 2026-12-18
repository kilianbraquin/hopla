import { z } from "zod";
import { GITHUB_HOST } from "../../links/addresses.ts";
import { requestGithub } from "./requests.ts";
import { readGhToken } from "./token.ts";

const UNAUTHORIZED = 401;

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

  const response = await requestGithub(
    tokenReading.token,
    "/user",
    { method: "GET" },
    fetchFromGithub,
  );
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (response.status === UNAUTHORIZED) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered the connection check with status ${response.status}`);
  }
  const { login } = userAnswerSchema.parse(await response.json());
  return { status: "connected", host: GITHUB_HOST, login };
}
