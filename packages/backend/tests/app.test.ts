import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, test } from "vitest";
import rootPackage from "../../../package.json" with { type: "json" };
import { createApp } from "../src/app.ts";
import { TEST_HOST } from "./test-app.ts";
import { openTestDatabase } from "./test-database.ts";

test("GET /health responds with an ok status and the version of the root package", async () => {
  const app = createApp(openTestDatabase());

  const response = await app.request("/health", { headers: { host: TEST_HOST } });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ status: "ok", version: rootPackage.version });
});

let clientBuildFolder: string;

function requestClientFile(path: string) {
  const app = createApp(openTestDatabase(), clientBuildFolder);
  return app.request(path, { headers: { host: TEST_HOST } });
}

beforeEach(() => {
  clientBuildFolder = mkdtempSync(join(tmpdir(), "hopla-client-"));
  mkdirSync(join(clientBuildFolder, "assets"));
  writeFileSync(join(clientBuildFolder, "index.html"), "<title>Hopla</title>");
  writeFileSync(join(clientBuildFolder, "assets", "index-abc123.js"), "export {};");
});

afterEach(() => {
  rmSync(clientBuildFolder, { recursive: true });
});

test("a page of the client is the index of the build, revalidated on every use", async () => {
  const response = await requestClientFile("/tasks/12");

  expect(response.status).toBe(200);
  expect(await response.text()).toBe("<title>Hopla</title>");
  expect(response.headers.get("cache-control")).toBe("no-cache");
});

test("a hashed asset is cached forever", async () => {
  const response = await requestClientFile("/assets/index-abc123.js");

  expect(response.status).toBe(200);
  expect(await response.text()).toBe("export {};");
  expect(response.headers.get("cache-control")).toBe("public, max-age=31536000, immutable");
});

test("a hashed asset of a previous build is not found, instead of answered by the index", async () => {
  const response = await requestClientFile("/assets/index-def456.js");

  expect(response.status).toBe(404);
  expect(response.headers.get("cache-control")).toBeNull();
});

test("an unknown API route is not answered by the client application", async () => {
  const response = await requestClientFile("/api/unknown");

  expect(response.status).toBe(404);
});
