import { Hono } from "hono";
import { createReleasesReader, type ReleasesReader } from "../releases/releases.ts";
import { HOPLA_VERSION, IS_INSTALLED_WITH_HOMEBREW, isNewerVersion } from "../version.ts";

export function createVersionRoutes(
  isInstalledWithHomebrew = IS_INSTALLED_WITH_HOMEBREW,
  readReleases: ReleasesReader = createReleasesReader(),
) {
  return new Hono()
    .get("/version", (context) =>
      context.json({ version: HOPLA_VERSION, isInstalledWithHomebrew }, 200),
    )
    .get("/version/latest", async (context) => {
      if (!isInstalledWithHomebrew) {
        return context.json(
          { error: "Only an installation of Hopla made with Homebrew asks for its latest release" },
          409,
        );
      }
      const reading = await readReleases();
      if (reading.status !== "found") {
        return context.json({ status: reading.status }, 502);
      }
      const [{ version }] = reading.releases;
      return context.json({ version, isNewer: isNewerVersion(version, HOPLA_VERSION) }, 200);
    })
    .get("/releases", async (context) => {
      const reading = await readReleases();
      if (reading.status !== "found") {
        return context.json({ status: reading.status }, 502);
      }
      return context.json(reading.releases, 200);
    });
}
