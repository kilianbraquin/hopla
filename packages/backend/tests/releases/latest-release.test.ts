import { afterEach, expect, test, vi } from "vitest";
import {
  createLatestReleaseReader,
  readLatestRelease,
  type LatestReleaseReading,
} from "../../src/releases/latest-release.ts";

const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";
const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
});

function answerWith(response: Response) {
  const requestedUrls: string[] = [];
  const fetchRelease: typeof fetch = async (input, init) => {
    requestedUrls.push(new Request(input, init).url);
    return response;
  };
  return { fetchRelease, requestedUrls };
}

function releaseResponse(tagName: string): Response {
  return Response.json({ tag_name: tagName, name: tagName, draft: false, prerelease: false });
}

test("readLatestRelease reads the version from the tag of the latest release", async () => {
  const { fetchRelease, requestedUrls } = answerWith(releaseResponse("v1.8.0"));

  const reading = await readLatestRelease(fetchRelease);

  expect(reading).toEqual({ status: "found", version: "1.8.0" });
  expect(requestedUrls).toEqual([LATEST_RELEASE_URL]);
});

test("readLatestRelease is refused once GitHub limits the requests without a token", async () => {
  for (const status of [403, 429]) {
    const { fetchRelease } = answerWith(new Response(null, { status }));

    expect(await readLatestRelease(fetchRelease)).toEqual({ status: "refused" });
  }
});

test("readLatestRelease cannot reach GitHub while the network fails", async () => {
  const fetchRelease: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readLatestRelease(fetchRelease)).toEqual({ status: "unreachable" });
});

test("readLatestRelease throws for a status it does not expect", async () => {
  const { fetchRelease } = answerWith(new Response(null, { status: 404 }));

  await expect(readLatestRelease(fetchRelease)).rejects.toThrow(
    "GitHub answered the request of the latest release of Hopla with status 404",
  );
});

test("readLatestRelease throws for a tag that is not a version", async () => {
  const { fetchRelease } = answerWith(releaseResponse("nightly"));

  await expect(readLatestRelease(fetchRelease)).rejects.toThrow();
});

function createCountingReader(readings: LatestReleaseReading[]) {
  let readCount = 0;
  const readKeptRelease = createLatestReleaseReader(async () => {
    readCount += 1;
    const reading = readings[readCount - 1];
    if (reading === undefined) {
      throw new Error(`No reading was prepared for the read number ${readCount}`);
    }
    return reading;
  });
  return { readKeptRelease, readCount: () => readCount };
}

test("createLatestReleaseReader keeps a found release for an hour", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const { readKeptRelease, readCount } = createCountingReader([
    { status: "found", version: "1.8.0" },
    { status: "found", version: "1.9.0" },
  ]);

  await readKeptRelease();
  vi.advanceTimersByTime(ONE_HOUR_IN_MILLISECONDS - 1);
  const keptReading = await readKeptRelease();
  vi.advanceTimersByTime(1);
  const newReading = await readKeptRelease();

  expect(keptReading).toEqual({ status: "found", version: "1.8.0" });
  expect(newReading).toEqual({ status: "found", version: "1.9.0" });
  expect(readCount()).toBe(2);
});

test.each<LatestReleaseReading>([{ status: "refused" }, { status: "unreachable" }])(
  "createLatestReleaseReader asks again for a release that was $status",
  async (failedReading) => {
    const { readKeptRelease, readCount } = createCountingReader([
      failedReading,
      { status: "found", version: "1.8.0" },
    ]);

    const firstReading = await readKeptRelease();
    const secondReading = await readKeptRelease();

    expect(firstReading).toEqual(failedReading);
    expect(secondReading).toEqual({ status: "found", version: "1.8.0" });
    expect(readCount()).toBe(2);
  },
);
