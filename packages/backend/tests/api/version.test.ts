import { beforeEach, expect, test } from "vitest";
import rootPackage from "../../../../package.json" with { type: "json" };
import { createVersionRoutes } from "../../src/api/version-routes.ts";
import type { LatestReleaseReading } from "../../src/releases/latest-release.ts";

let latestReleaseReading: LatestReleaseReading;

async function getVersionResponse(path: string, isInstalledWithHomebrew = false) {
  const routes = createVersionRoutes(isInstalledWithHomebrew, async () => latestReleaseReading);
  return routes.request(path);
}

beforeEach(() => {
  latestReleaseReading = { status: "found", version: rootPackage.version };
});

test("GET /version answers the version of the root package", async () => {
  const response = await getVersionResponse("/version");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    version: rootPackage.version,
    isInstalledWithHomebrew: false,
  });
});

test("GET /version tells an installation made with Homebrew", async () => {
  const response = await getVersionResponse("/version", true);

  expect(await response.json()).toMatchObject({ isInstalledWithHomebrew: true });
});

test("GET /version/latest answers a latest release newer than the running version", async () => {
  latestReleaseReading = { status: "found", version: "99.0.0" };

  const response = await getVersionResponse("/version/latest");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ version: "99.0.0", isNewer: true });
});

test("GET /version/latest answers a latest release that is the running version", async () => {
  const response = await getVersionResponse("/version/latest");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ version: rootPackage.version, isNewer: false });
});

test("GET /version/latest answers 502 while GitHub refuses or cannot be reached", async () => {
  for (const status of ["refused", "unreachable"] as const) {
    latestReleaseReading = { status };

    const response = await getVersionResponse("/version/latest");

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ status });
  }
});
