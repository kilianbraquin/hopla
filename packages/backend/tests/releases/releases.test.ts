import { afterEach, expect, test, vi } from "vitest";
import {
  createReleasesReader,
  readReleases,
  type ReleasesReading,
} from "../../src/releases/releases.ts";

const RELEASES_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases?per_page=30";
const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

function answerWith(response: Response) {
  const requestedUrls: string[] = [];
  const fetchFromGithub: typeof fetch = async (input, init) => {
    requestedUrls.push(new Request(input, init).url);
    return response;
  };
  return { fetchFromGithub, requestedUrls };
}

function release(tagName: string, body: string | null, prerelease = false) {
  return { tag_name: tagName, name: tagName, body, draft: false, prerelease };
}

test("readReleases reads the version of each release from its tag and its description", async () => {
  const { fetchFromGithub, requestedUrls } = answerWith(
    Response.json([release("v1.8.0", "### Features"), release("v1.7.0", "### Bug Fixes")]),
  );

  const reading = await readReleases(fetchFromGithub);

  expect(reading).toEqual({
    status: "found",
    releases: [
      { version: "1.8.0", description: "### Features" },
      { version: "1.7.0", description: "### Bug Fixes" },
    ],
  });
  expect(requestedUrls).toEqual([RELEASES_URL]);
});

test("readReleases reads a release without a description", async () => {
  const { fetchFromGithub } = answerWith(Response.json([release("v1.8.0", null)]));

  expect(await readReleases(fetchFromGithub)).toEqual({
    status: "found",
    releases: [{ version: "1.8.0", description: "" }],
  });
});

test("readReleases leaves out a prerelease", async () => {
  const { fetchFromGithub } = answerWith(
    Response.json([release("v2.0.0-rc.1", "", true), release("v1.8.0", "")]),
  );

  expect(await readReleases(fetchFromGithub)).toEqual({
    status: "found",
    releases: [{ version: "1.8.0", description: "" }],
  });
});

test("readReleases cannot reach GitHub once it limits the requests without a token", async () => {
  const { fetchFromGithub } = answerWith(new Response(null, { status: 403 }));

  expect(await readReleases(fetchFromGithub)).toEqual({ status: "unreachable" });
});

test("readReleases cannot reach GitHub while the network fails", async () => {
  const fetchFromGithub: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readReleases(fetchFromGithub)).toEqual({ status: "unreachable" });
});

test("readReleases throws for a status it does not expect", async () => {
  const { fetchFromGithub } = answerWith(new Response(null, { status: 404 }));

  await expect(readReleases(fetchFromGithub)).rejects.toThrow(
    "GitHub answered the request of the releases of Hopla with status 404",
  );
});

test("readReleases throws for a tag that is not a version", async () => {
  const { fetchFromGithub } = answerWith(Response.json([release("nightly", "")]));

  await expect(readReleases(fetchFromGithub)).rejects.toThrow();
});

function foundRelease(version: string): ReleasesReading {
  return { status: "found", releases: [{ version, description: "" }] };
}

function createCountingReader(readings: ReleasesReading[]) {
  let readCount = 0;
  const readKeptReleases = createReleasesReader(async () => {
    readCount += 1;
    const reading = readings[readCount - 1];
    if (reading === undefined) {
      throw new Error(`No reading was prepared for the read number ${readCount}`);
    }
    return reading;
  });
  return { readKeptReleases, readCount: () => readCount };
}

test("createReleasesReader keeps the found releases for an hour", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const { readKeptReleases, readCount } = createCountingReader([
    foundRelease("1.8.0"),
    foundRelease("1.9.0"),
  ]);

  await readKeptReleases();
  vi.advanceTimersByTime(ONE_HOUR_IN_MILLISECONDS - 1);
  const keptReading = await readKeptReleases();
  vi.advanceTimersByTime(1);
  const newReading = await readKeptReleases();

  expect(keptReading).toEqual(foundRelease("1.8.0"));
  expect(newReading).toEqual(foundRelease("1.9.0"));
  expect(readCount()).toBe(2);
});

test("createReleasesReader asks again for releases that were unreachable", async () => {
  const { readKeptReleases, readCount } = createCountingReader([
    { status: "unreachable" },
    foundRelease("1.8.0"),
  ]);

  const firstReading = await readKeptReleases();
  const secondReading = await readKeptReleases();

  expect(firstReading).toEqual({ status: "unreachable" });
  expect(secondReading).toEqual(foundRelease("1.8.0"));
  expect(readCount()).toBe(2);
});
