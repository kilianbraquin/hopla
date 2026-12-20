import { beforeEach, expect, test } from "vitest";
import rootPackage from "../../../../package.json" with { type: "json" };
import { createVersionRoutes } from "../../src/api/version-routes.ts";
import type { LatestVersionReading } from "../../src/releases/latest-version.ts";
import { openApiWithSampleTasks } from "./sample-api.ts";

let latestVersionReading: LatestVersionReading;
let readCount: number;

async function getVersionResponse(path: string, isInstalledWithHomebrew = true) {
  const routes = createVersionRoutes(isInstalledWithHomebrew, async () => {
    readCount += 1;
    return latestVersionReading;
  });
  return routes.request(path);
}

beforeEach(() => {
  latestVersionReading = { status: "found", version: rootPackage.version };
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
  latestVersionReading = { status: "found", version: "99.0.0" };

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
    latestVersionReading = { status };

    const response = await getVersionResponse("/version/latest");

    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ status });
  }
});

test("GET /version/latest answers 409 for an installation not made with Homebrew and asks nothing of GitHub", async () => {
  const response = await getVersionResponse("/version/latest", false);

  expect(response.status).toBe(409);
  expect(await response.json()).toEqual({
    error: "Only an installation of Hopla made with Homebrew asks for its latest release",
  });
  expect(readCount).toBe(0);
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
