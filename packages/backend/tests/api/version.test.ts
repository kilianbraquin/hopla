import { beforeEach, expect, test } from "vitest";
import rootPackage from "../../../../package.json" with { type: "json" };
import { createVersionRoutes } from "../../src/api/version-routes.ts";
import type { ReleasesReading } from "../../src/releases/releases.ts";
import { openApiWithSampleTasks } from "./sample-api.ts";

let releasesReading: ReleasesReading;
let readCount: number;

function foundRelease(version: string): ReleasesReading {
  return { status: "found", releases: [{ version, description: "" }] };
}

async function getVersionResponse(path: string, isInstalledWithHomebrew = true) {
  const routes = createVersionRoutes(isInstalledWithHomebrew, async () => {
    readCount += 1;
    return releasesReading;
  });
  return routes.request(path);
}

beforeEach(() => {
  releasesReading = foundRelease(rootPackage.version);
  readCount = 0;
});

test("GET /version answers the version of the root package and whether Homebrew installed it", async () => {
  const response = await getVersionResponse("/version", false);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    version: rootPackage.version,
    isInstalledWithHomebrew: false,
  });
});

test("GET /version/latest answers a latest release newer than the running version", async () => {
  releasesReading = foundRelease("99.0.0");

  const response = await getVersionResponse("/version/latest");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ version: "99.0.0", isNewer: true });
});

test("GET /version/latest answers a latest release that is the running version", async () => {
  const response = await getVersionResponse("/version/latest");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ version: rootPackage.version, isNewer: false });
});

test("GET /version/latest answers 502 while GitHub cannot be reached", async () => {
  releasesReading = { status: "unreachable" };

  const response = await getVersionResponse("/version/latest");

  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ status: "unreachable" });
});

test("GET /version/latest answers 409 for an installation not made with Homebrew and asks nothing of GitHub", async () => {
  const response = await getVersionResponse("/version/latest", false);

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: "Only an installation of Hopla made with Homebrew asks for its latest release",
  });
  expect(readCount).toBe(0);
});

test("GET /releases answers the releases with their description, to an installation not made with Homebrew too", async () => {
  releasesReading = {
    status: "found",
    releases: [
      { version: "1.8.0", description: "### Features" },
      { version: "1.7.0", description: "### Bug Fixes" },
    ],
  };

  const response = await getVersionResponse("/releases", false);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(releasesReading.releases);
});

test("GET /releases answers 502 while GitHub cannot be reached", async () => {
  releasesReading = { status: "unreachable" };

  const response = await getVersionResponse("/releases");

  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ status: "unreachable" });
});

test("the application serves the version and refuses the latest version to a checkout", async () => {
  const { get } = openApiWithSampleTasks();

  const versionResponse = await get("/api/version");
  const latestVersionResponse = await get("/api/version/latest");

  expect(await versionResponse.json()).toEqual({
    version: rootPackage.version,
    isInstalledWithHomebrew: false,
  });
  expect(latestVersionResponse.status).toBe(409);
});
