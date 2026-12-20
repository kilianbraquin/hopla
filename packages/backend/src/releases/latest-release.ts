import { z } from "zod";
import { isNetworkFailure } from "../integrations/network-failures.ts";

// The formula of the Homebrew tap names a release once `update-hopla` has run: until then, the
// latest release is one that `brew upgrade` does not install yet.
const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";
const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
// Without a token, GitHub answers 60 requests an hour from an address, the ones of the other
// programs of the machine included, and refuses the next ones.
const RATE_LIMIT_STATUSES = [403, 429];

// release-please names the tag of a release after its version.
const latestReleaseSchema = z.object({ tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/) });

export type LatestReleaseReading =
  | { status: "found"; version: string }
  | { status: "refused" | "unreachable" };

export type LatestReleaseReader = () => Promise<LatestReleaseReading>;

async function requestLatestRelease(fetchRelease: typeof fetch): Promise<Response | "unreachable"> {
  try {
    return await fetchRelease(LATEST_RELEASE_URL, {
      headers: { accept: "application/vnd.github+json" },
      signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
    });
  } catch (error) {
    if (isNetworkFailure(error)) {
      return "unreachable";
    }
    throw error;
  }
}

export async function readLatestRelease(
  fetchRelease: typeof fetch = fetch,
): Promise<LatestReleaseReading> {
  const response = await requestLatestRelease(fetchRelease);
  if (response === "unreachable") {
    return { status: "unreachable" };
  }
  if (RATE_LIMIT_STATUSES.includes(response.status)) {
    return { status: "refused" };
  }
  if (!response.ok) {
    throw new Error(
      `GitHub answered the request of the latest release of Hopla with status ${response.status}`,
    );
  }
  const { tag_name: tagName } = latestReleaseSchema.parse(await response.json());
  return { status: "found", version: tagName.slice("v".length) };
}
