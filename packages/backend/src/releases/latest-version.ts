import { z } from "zod";
import { requestService } from "../integrations/service-requests.ts";

// The formula of the Homebrew tap is updated after a release is published: until then, the latest
// release is one that `brew upgrade` does not install yet.
const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";
const KEPT_VERSION_LIFETIME_IN_MILLISECONDS = 60 * 60 * 1000;
// Without a token, GitHub refuses a request for its limits alone, which its headers do not always
// tell: it answers 60 requests an hour, the ones of the other programs of the machine included.
const FORBIDDEN = 403;

// release-please names the tag of a release after its version.
const latestReleaseSchema = z.object({ tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/) });

/** @internal */
export type LatestVersionReading = { status: "found"; version: string } | { status: "unreachable" };

export type LatestVersionReader = () => Promise<LatestVersionReading>;

/** @internal */
export async function readLatestVersion(
  fetchRelease: typeof fetch = fetch,
): Promise<LatestVersionReading> {
  const description = "the request of the latest release of Hopla";
  const response = await requestService(
    LATEST_RELEASE_URL,
    {
      method: "GET",
      description,
      headers: { accept: "application/vnd.github+json" },
    },
    fetchRelease,
  );
  if (response === "unreachable" || response.status === FORBIDDEN) {
    return { status: "unreachable" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${description} with status ${response.status}`);
  }
  const { tag_name: tagName } = latestReleaseSchema.parse(await response.json());
  return { status: "found", version: tagName.slice("v".length) };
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
