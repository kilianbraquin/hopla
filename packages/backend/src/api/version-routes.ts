import { Hono } from "hono";
import { createLatestVersionReader, type LatestVersionReader } from "../releases/latest-version.ts";
import { HOPLA_VERSION, IS_INSTALLED_WITH_HOMEBREW, isNewerVersion } from "../version.ts";

export function createVersionRoutes(
  isInstalledWithHomebrew = IS_INSTALLED_WITH_HOMEBREW,
  readLatestVersion: LatestVersionReader = createLatestVersionReader(),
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
      const reading = await readLatestVersion();
      if (reading.status !== "found") {
        return context.json({ status: reading.status }, 502);
      }
      const { version } = reading;
      return context.json({ version, isNewer: isNewerVersion(version, HOPLA_VERSION) }, 200);
    });
}
