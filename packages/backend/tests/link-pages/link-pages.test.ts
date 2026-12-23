import { afterEach, expect, test, vi } from "vitest";
import {
  createLinkPageReader,
  readLinkPage,
  type KeptLinkPages,
  type LinkPageReading,
} from "../../src/link-pages/link-pages.ts";
import type { SiteNetwork } from "../../src/link-pages/site-networks.ts";

const LINK_URL = "https://docs.example.com/guides/start";
const PAGE_HTML = `<head>
  <title>Getting started | Example Docs</title>
  <link rel="icon" href="/icons/favicon.svg">
</head>`;
const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const PRIVATE_HOSTNAMES = ["intranet.example.com", "192.168.1.1"];

function htmlResponse(html: string, status = 200): Response {
  return new Response(html, { status, headers: { "content-type": "text/html; charset=utf-8" } });
}

function redirectTo(location: string): Response {
  return new Response(null, { status: 302, headers: { location } });
}

function answerWith(responsesByUrl: Record<string, Response>) {
  const requests: Request[] = [];
  const fetchPage: typeof fetch = async (input, init) => {
    const request = new Request(input, init);
    requests.push(request);
    const response = responsesByUrl[request.url];
    if (response === undefined) {
      throw new Error(`No response was prepared for ${request.url}`);
    }
    return response;
  };
  return { fetchPage, requests };
}

async function findNetwork({ hostname }: URL): Promise<SiteNetwork> {
  return PRIVATE_HOSTNAMES.includes(hostname) ? "private" : "public";
}

function readPage(url: string, responsesByUrl: Record<string, Response>) {
  return readLinkPage(url, answerWith(responsesByUrl).fetchPage, findNetwork);
}

afterEach(() => {
  vi.useRealTimers();
});

test("readLinkPage reads the title and the favicon of the page of the link", async () => {
  const reading = await readPage(LINK_URL, { [LINK_URL]: htmlResponse(PAGE_HTML) });

  expect(reading).toEqual({
    status: "read",
    page: {
      title: "Getting started | Example Docs",
      faviconUrl: "https://docs.example.com/icons/favicon.svg",
    },
  });
});

test("readLinkPage asks for the page of the link without following its redirects", async () => {
  const { fetchPage, requests } = answerWith({ [LINK_URL]: htmlResponse(PAGE_HTML) });

  await readLinkPage(LINK_URL, fetchPage, findNetwork);

  expect(requests).toHaveLength(1);
  expect(requests[0]?.method).toBe("GET");
  expect(requests[0]?.url).toBe(LINK_URL);
  expect(requests[0]?.redirect).toBe("manual");
});

test("readLinkPage reads the page the link redirects to", async () => {
  const reading = await readPage("https://example.com/start", {
    "https://example.com/start": redirectTo("https://www.example.com/start"),
    "https://www.example.com/start": redirectTo("/en/start"),
    "https://www.example.com/en/start": htmlResponse(
      `<title>Start</title><link rel="icon" href="favicon.png">`,
    ),
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: "Start", faviconUrl: "https://www.example.com/en/favicon.png" },
  });
});

test("readLinkPage gives one deadline to the request of a page and to its redirects", async () => {
  const signals: unknown[] = [];
  const { fetchPage } = answerWith({
    [LINK_URL]: redirectTo("/start"),
    "https://docs.example.com/start": htmlResponse(PAGE_HTML),
  });

  await readLinkPage(
    LINK_URL,
    async (input, init) => {
      signals.push(init?.signal);
      return fetchPage(input, init);
    },
    findNetwork,
  );

  expect(signals).toEqual([expect.any(AbortSignal), expect.any(AbortSignal)]);
  expect(signals[1]).toBe(signals[0]);
});

test("readLinkPage leaves out the title of a page of another site, which signs in", async () => {
  const reading = await readPage(LINK_URL, {
    [LINK_URL]: redirectTo("https://accounts.example.com/sign-in"),
    "https://accounts.example.com/sign-in": htmlResponse(
      `<title>Sign in</title><link rel="icon" href="/favicon.png">`,
    ),
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: null, faviconUrl: "https://accounts.example.com/favicon.png" },
  });
});

test("readLinkPage gives up on a link that never stops redirecting", async () => {
  const reading = await readPage(LINK_URL, { [LINK_URL]: redirectTo(LINK_URL) });

  expect(reading).toEqual({ status: "unreachable" });
});

test("readLinkPage reads the favicon of the error page of a site that refuses the page", async () => {
  const reading = await readPage(LINK_URL, {
    [LINK_URL]: htmlResponse(
      `<title>Page not found</title><link rel="icon" href="/favicon.png">`,
      404,
    ),
  });

  expect(reading).toEqual({
    status: "refused",
    page: { title: null, faviconUrl: "https://docs.example.com/favicon.png" },
  });
});

test("readLinkPage falls back on the favicon.ico of the site for a page that is not HTML", async () => {
  const fileUrl = "https://docs.example.com/files/report.pdf";

  const reading = await readPage(fileUrl, {
    [fileUrl]: new Response("<title>Not a page</title>", {
      headers: { "content-type": "application/pdf" },
    }),
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: null, faviconUrl: "https://docs.example.com/favicon.ico" },
  });
});

test.each(["https://intranet.example.com/wiki", "http://192.168.1.1/"])(
  "readLinkPage does not ask for %s, a page of a private network",
  async (url) => {
    const { fetchPage, requests } = answerWith({});

    const reading = await readLinkPage(url, fetchPage, findNetwork);

    expect(reading).toEqual({ status: "private" });
    expect(requests).toEqual([]);
  },
);

test("readLinkPage does not follow a redirect to a private network", async () => {
  const { fetchPage, requests } = answerWith({
    [LINK_URL]: redirectTo("http://192.168.1.1/restart"),
  });

  const reading = await readLinkPage(LINK_URL, fetchPage, findNetwork);

  expect(reading).toEqual({ status: "private" });
  expect(requests.map(({ url }) => url)).toEqual([LINK_URL]);
});

test("readLinkPage leaves out a favicon of a private network", async () => {
  const reading = await readPage(LINK_URL, {
    [LINK_URL]: htmlResponse(`
      <link rel="icon" href="http://192.168.1.1/restart" type="image/svg+xml">
      <link rel="icon" href="/favicon-32.png" sizes="32x32">
    `),
  });

  expect(reading).toMatchObject({
    page: { faviconUrl: "https://docs.example.com/favicon-32.png" },
  });
});

test("readLinkPage falls back on the favicon.ico of the site when every favicon is private", async () => {
  const reading = await readPage(LINK_URL, {
    [LINK_URL]: htmlResponse(`<link rel="icon" href="https://intranet.example.com/icon.png">`),
  });

  expect(reading).toMatchObject({
    page: { faviconUrl: "https://docs.example.com/favicon.ico" },
  });
});

test("readLinkPage tells when the name of the site leads nowhere", async () => {
  const { fetchPage, requests } = answerWith({});

  const reading = await readLinkPage(LINK_URL, fetchPage, async () => "notFound");

  expect(reading).toEqual({ status: "unreachable" });
  expect(requests).toEqual([]);
});

test.each([
  ["cannot be reached", new TypeError("fetch failed")],
  ["does not answer in time", new DOMException("The operation timed out", "TimeoutError")],
])("readLinkPage tells when the site %s", async (_failure, error) => {
  const reading = await readLinkPage(
    LINK_URL,
    async () => {
      throw error;
    },
    findNetwork,
  );

  expect(reading).toEqual({ status: "unreachable" });
});

function createCountingReader(readings: LinkPageReading[]) {
  const readUrls: string[] = [];
  const readKeptPage = createLinkPageReader(async (url) => {
    readUrls.push(url);
    const reading = readings[readUrls.length - 1];
    if (reading === undefined) {
      throw new Error(`No reading was prepared for the read number ${readUrls.length}`);
    }
    return reading;
  });
  return { readKeptPage, readUrls };
}

function readingTitled(title: string): LinkPageReading {
  return { status: "read", page: { title, faviconUrl: "https://docs.example.com/favicon.ico" } };
}

test("createLinkPageReader keeps a page that was read for a day", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const { readKeptPage, readUrls } = createCountingReader([
    readingTitled("First read"),
    readingTitled("Second read"),
  ]);

  await readKeptPage(LINK_URL);
  vi.advanceTimersByTime(ONE_DAY_IN_MILLISECONDS - 1);
  const keptReading = await readKeptPage(LINK_URL);
  vi.advanceTimersByTime(1);
  const newReading = await readKeptPage(LINK_URL);

  expect(keptReading).toEqual(readingTitled("First read"));
  expect(newReading).toEqual(readingTitled("Second read"));
  expect(readUrls).toEqual([LINK_URL, LINK_URL]);
});

test("createLinkPageReader keeps the page of each link apart", async () => {
  const { readKeptPage, readUrls } = createCountingReader([
    readingTitled("Start"),
    readingTitled("Install"),
  ]);

  await readKeptPage(LINK_URL);
  const otherReading = await readKeptPage("https://docs.example.com/guides/install");

  expect(otherReading).toEqual(readingTitled("Install"));
  expect(readUrls).toEqual([LINK_URL, "https://docs.example.com/guides/install"]);
});

test("createLinkPageReader forgets the pages kept for more than a day when it keeps another one", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  const keptPages: KeptLinkPages = new Map();
  const readKeptPage = createLinkPageReader(async (url) => readingTitled(url), keptPages);
  const oldUrl = "https://docs.example.com/guides/old";
  const recentUrl = "https://docs.example.com/guides/recent";

  await readKeptPage(oldUrl);
  vi.advanceTimersByTime(ONE_DAY_IN_MILLISECONDS - 1);
  await readKeptPage(recentUrl);
  vi.advanceTimersByTime(1);
  await readKeptPage(LINK_URL);

  expect([...keptPages.keys()]).toEqual([recentUrl, LINK_URL]);
});

test.each<LinkPageReading>([
  { status: "unreachable" },
  { status: "private" },
  { status: "refused", page: { title: null, faviconUrl: "https://docs.example.com/favicon.ico" } },
])("createLinkPageReader asks again for a page that was $status", async (failedReading) => {
  const { readKeptPage, readUrls } = createCountingReader([failedReading, readingTitled("Start")]);

  const firstReading = await readKeptPage(LINK_URL);
  const secondReading = await readKeptPage(LINK_URL);

  expect(firstReading).toEqual(failedReading);
  expect(secondReading).toEqual(readingTitled("Start"));
  expect(readUrls).toEqual([LINK_URL, LINK_URL]);
});
