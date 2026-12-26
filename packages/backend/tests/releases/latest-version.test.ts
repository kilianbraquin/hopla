import { afterEach, expect, test, vi } from "vitest";
import {
  createLatestVersionReader,
  readLatestVersion,
  type LatestVersionReading,
} from "../../src/releases/latest-version.ts";

const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";
const ONE_HOUR_IN_MILLISECONDS = 60 * 60 * 1000;

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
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

test("readLatestVersion reads the version from the tag of the latest release", async () => {
  const { fetchRelease, requestedUrls } = answerWith(releaseResponse("v1.8.0"));

  const reading = await readLatestVersion(fetchRelease);

  expect(reading).toEqual({ status: "found", version: "1.8.0" });
  expect(requestedUrls).toEqual([LATEST_RELEASE_URL]);
});

test("readLatestVersion is refused once GitHub limits the requests without a token", async () => {
  const { fetchRelease } = answerWith(new Response(null, { status: 403 }));

  expect(await readLatestVersion(fetchRelease)).toEqual({ status: "refused" });
});

test("readLatestVersion cannot reach GitHub while the network fails", async () => {
  const fetchRelease: typeof fetch = async () => {
    throw new TypeError("fetch failed");
  };

  expect(await readLatestVersion(fetchRelease)).toEqual({ status: "unreachable" });
});

test("readLatestVersion cannot reach GitHub while it fails to answer", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const { fetchRelease } = answerWith(new Response(null, { status: 503 }));

  expect(await readLatestVersion(fetchRelease)).toEqual({ status: "unreachable" });
});

test("readLatestVersion sends its request with a deadline", async () => {
  const signals: unknown[] = [];

  await readLatestVersion(async (_input, init) => {
    signals.push(init?.signal);
    return releaseResponse("v1.8.0");
  });

  expect(signals).toEqual([expect.any(AbortSignal)]);
});

test("readLatestVersion cannot reach GitHub once the deadline passes while it reads the answer", async () => {
  const fetchRelease: typeof fetch = async () =>
    new Response(
      new ReadableStream({
        start(controller) {
          controller.error(new DOMException("The operation timed out", "TimeoutError"));
        },
      }),
    );

  expect(await readLatestVersion(fetchRelease)).toEqual({ status: "unreachable" });
});

test("readLatestVersion throws for a status it does not expect", async () => {
  const { fetchRelease } = answerWith(new Response(null, { status: 404 }));

  await expect(readLatestVersion(fetchRelease)).rejects.toThrow(
    "GitHub answered the request of the latest release of Hopla with status 404",
  );
});

test("readLatestVersion throws for a tag that is not a version", async () => {
  const { fetchRelease } = answerWith(releaseResponse("nightly"));

  await expect(readLatestVersion(fetchRelease)).rejects.toThrow();
});

function createCountingReader(readings: LatestVersionReading[]) {
  let readCount = 0;
  const readKeptVersion = createLatestVersionReader(async () => {
    readCount += 1;
    const reading = readings[readCount - 1];
    if (reading === undefined) {
      throw new Error(`No reading was prepared for the read number ${readCount}`);
    }
    return reading;
  });
  return { readKeptVersion, readCount: () => readCount };
}

test("createLatestVersionReader keeps a found version for an hour", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const { readKeptVersion, readCount } = createCountingReader([
    { status: "found", version: "1.8.0" },
    { status: "found", version: "1.9.0" },
  ]);

  await readKeptVersion();
  vi.advanceTimersByTime(ONE_HOUR_IN_MILLISECONDS - 1);
  const keptReading = await readKeptVersion();
  vi.advanceTimersByTime(1);
  const newReading = await readKeptVersion();

  expect(keptReading).toEqual({ status: "found", version: "1.8.0" });
  expect(newReading).toEqual({ status: "found", version: "1.9.0" });
  expect(readCount()).toBe(2);
});

test.each<LatestVersionReading>([{ status: "refused" }, { status: "unreachable" }])(
  "createLatestVersionReader asks again for a version that was $status",
  async (failedReading) => {
    const { readKeptVersion, readCount } = createCountingReader([
      failedReading,
      { status: "found", version: "1.8.0" },
    ]);

    const firstReading = await readKeptVersion();
    const secondReading = await readKeptVersion();

    expect(firstReading).toEqual(failedReading);
    expect(secondReading).toEqual({ status: "found", version: "1.8.0" });
    expect(readCount()).toBe(2);
  },
);
