import { z } from "zod";
import { requestService } from "../integrations/service-requests.ts";

// The formula of the Homebrew tap is updated after a release is published: until then, the latest
// release is one that `brew upgrade` does not install yet.
const RELEASES_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases?per_page=30";
const KEPT_RELEASES_LIFETIME_IN_MILLISECONDS = 60 * 60 * 1000;
// Without a token, GitHub refuses a request for its limits alone, which its headers do not always
// tell: it answers 60 requests an hour, the ones of the other programs of the machine included.
const FORBIDDEN = 403;

const releaseSchema = z
  .object({
    // release-please names the tag of a release after its version.
    tag_name: z.string().regex(/^v\d+\.\d+\.\d+$/),
    body: z.string().nullable(),
  })
  .transform(({ tag_name: tagName, body }) => ({
    version: tagName.slice("v".length),
    description: body ?? "",
  }));

// GitHub lists the latest release first, a prerelease included, which is no version to update to and
// whose tag (`v2.0.0-rc.1`) is not one that `isNewerVersion` compares.
const releasesSchema = z
  .array(z.looseObject({ prerelease: z.boolean() }))
  .transform((releases): unknown => releases.filter(({ prerelease }) => !prerelease))
  .pipe(z.tuple([releaseSchema], releaseSchema));

type Releases = z.infer<typeof releasesSchema>;

/** @internal */
export type ReleasesReading = { status: "found"; releases: Releases } | { status: "unreachable" };

export type ReleasesReader = () => Promise<ReleasesReading>;

/** @internal */
export async function readReleases(
  fetchFromGithub: typeof fetch = fetch,
): Promise<ReleasesReading> {
  const description = "the request of the releases of Hopla";
  const response = await requestService(
    RELEASES_URL,
    {
      method: "GET",
      description,
      headers: { accept: "application/vnd.github+json" },
    },
    fetchFromGithub,
  );
  if (response === "unreachable" || response.status === FORBIDDEN) {
    return { status: "unreachable" };
  }
  if (!response.ok) {
    throw new Error(`GitHub answered ${description} with status ${response.status}`);
  }
  return { status: "found", releases: releasesSchema.parse(await response.json()) };
}

// Every tab, reload and synchronization of the client asks for the latest version: the found
// releases are kept for an hour rather than asked of GitHub each time. A failed reading is asked for
// again at the next request.
export function createReleasesReader(
  readFromGithub: ReleasesReader = readReleases,
): ReleasesReader {
  let keptReleases: { releases: Releases; expiresAt: number } | null = null;
  return async () => {
    if (keptReleases !== null && keptReleases.expiresAt > Date.now()) {
      return { status: "found", releases: keptReleases.releases };
    }
    const reading = await readFromGithub();
    if (reading.status === "found") {
      keptReleases = {
        releases: reading.releases,
        expiresAt: Date.now() + KEPT_RELEASES_LIFETIME_IN_MILLISECONDS,
      };
    }
    return reading;
  };
}
