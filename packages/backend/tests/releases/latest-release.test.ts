import { expect, test } from "vitest";
import { readLatestRelease } from "../../src/releases/latest-release.ts";

const LATEST_RELEASE_URL = "https://api.github.com/repos/kilianbraquin/hopla/releases/latest";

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
