import { z } from "zod";
import { isNetworkFailure } from "../integrations/network-failures.ts";

// The formula of the Homebrew tap is updated after a release is published: until then, the latest
// release is one that `brew upgrade` does not install yet.
const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";
const ANSWER_DEADLINE_IN_MILLISECONDS = 10_000;
const KEPT_VERSION_LIFETIME_IN_MILLISECONDS = 60 * 60 * 1000;
// Without a token, GitHub answers 60 requests an hour from an address, the ones of the other
// programs of the machine included, and refuses the next ones.
const RATE_LIMIT_STATUSES = [403, 429];
const FIRST_SERVER_ERROR_STATUS = 500;

// release-please names the tag of a release after its version.
const latestReleaseSchema = z.object({ tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/) });

/** @internal */
export type LatestVersionReading =
  | { status: "found"; version: string }
  | { status: "refused" | "unreachable" };

export type LatestVersionReader = () => Promise<LatestVersionReading>;

// The deadline of the request also covers the reading of its body, which can fail as the network
// does.
async function requestLatestVersion(fetchRelease: typeof fetch): Promise<LatestVersionReading> {
  const response = await fetchRelease(LATEST_RELEASE_URL, {
    headers: { accept: "application/vnd.github+json" },
    signal: AbortSignal.timeout(ANSWER_DEADLINE_IN_MILLISECONDS),
  });
  if (RATE_LIMIT_STATUSES.includes(response.status)) {
    await response.body?.cancel();
    return { status: "refused" };
  }
  if (response.status >= FIRST_SERVER_ERROR_STATUS) {
    await response.body?.cancel();
    return { status: "unreachable" };
  }
  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(
      `GitHub answered the request of the latest release of Hopla with status ${response.status}`,
    );
  }
  const { tag_name: tagName } = latestReleaseSchema.parse(await response.json());
  return { status: "found", version: tagName.slice("v".length) };
}

/** @internal */
export async function readLatestVersion(
  fetchRelease: typeof fetch = fetch,
): Promise<LatestVersionReading> {
  try {
    return await requestLatestVersion(fetchRelease);
  } catch (error) {
    if (isNetworkFailure(error)) {
      return { status: "unreachable" };
    }
    throw error;
  }
}

// Every tab, reload and synchronization of the client asks for the latest version: a found one is
// kept for an hour rather than asked of GitHub each time. A failed reading is asked for again at
// the next request.
export function createLatestVersionReader(
  readVersion: LatestVersionReader = readLatestVersion,
): LatestVersionReader {
  let keptVersion: { version: string; expiresAt: number } | null = null;
  return async () => {
    if (keptVersion !== null && keptVersion.expiresAt > Date.now()) {
      return { status: "found", version: keptVersion.version };
    }
    const reading = await readVersion();
    if (reading.status === "found") {
      keptVersion = {
        version: reading.version,
        expiresAt: Date.now() + KEPT_VERSION_LIFETIME_IN_MILLISECONDS,
      };
    }
    return reading;
  };
}
