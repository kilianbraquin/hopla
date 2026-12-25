import { createServer, type OutgoingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import {
  createLinkPageReader,
  readLinkPage,
  type KeptLinkPages,
  type LinkPageReading,
} from "../../src/link-pages/link-pages.ts";
import { createPublicFetch } from "../../src/link-pages/public-fetch.ts";
import { lookUpPublicHostname } from "../../src/link-pages/site-networks.ts";

type Answer = { status: number; headers: OutgoingHttpHeaders; body: string };

const LINK_URL = "https://docs.example.com/guides/start";
const PAGE_HTML = `<head>
  <title>Getting started | Example Docs</title>
  <link rel="icon" href="/icons/favicon.svg">
</head>`;
const ONE_DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;
const PRIVATE_HOSTNAMES = ["intranet.example.com", "192.168.1.1"];

let server: Server;
let port: number;
let answersByUrl: Record<string, Answer>;
let requestedUrls: string[];

function urlOf(hostname: string, path: string): string {
  return `http://${hostname}:${port}${path}`;
}

function answerHtml(body: string, status = 200): Answer {
  return { status, headers: { "content-type": "text/html; charset=utf-8" }, body };
}

function redirectTo(location: string): Answer {
  return { status: 302, headers: { location }, body: "" };
}

// The sites of example.com are the local server, and the other names are looked up for real.
const fetchPage = createPublicFetch(async (hostname) =>
  hostname.endsWith(".example.com")
    ? [{ address: "127.0.0.1", family: 4 }]
    : lookUpPublicHostname(hostname),
);

async function isPublic({ hostname }: URL): Promise<boolean> {
  return !PRIVATE_HOSTNAMES.includes(hostname);
}

function readPage(url: string, preparedAnswersByUrl: Record<string, Answer>) {
  answersByUrl = preparedAnswersByUrl;
  return readLinkPage(url, fetchPage, isPublic);
}

beforeEach(async () => {
  answersByUrl = {};
  requestedUrls = [];
  server = createServer((request, response) => {
    const url = `http://${request.headers.host}${request.url}`;
    requestedUrls.push(url);
    const { status, headers, body } = answersByUrl[url] ?? answerHtml("", 500);
    response.writeHead(status, headers).end(body);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  ({ port } = server.address() as AddressInfo);
});

afterEach(() => {
  vi.useRealTimers();
  server.closeAllConnections();
  server.close();
});

test("readLinkPage reads the title and the favicon of the page of the link", async () => {
  const url = urlOf("docs.example.com", "/guides/start");

  const reading = await readPage(url, { [url]: answerHtml(PAGE_HTML) });

  expect(reading).toEqual({
    status: "read",
    page: {
      title: "Getting started | Example Docs",
      faviconUrl: urlOf("docs.example.com", "/icons/favicon.svg"),
    },
  });
  expect(requestedUrls).toEqual([url]);
});

test("readLinkPage reads the page the link redirects to", async () => {
  const url = urlOf("docs.example.com", "/start");

  const reading = await readPage(url, {
    [url]: redirectTo(urlOf("www.docs.example.com", "/start")),
    [urlOf("www.docs.example.com", "/start")]: redirectTo("/en/start"),
    [urlOf("www.docs.example.com", "/en/start")]: answerHtml(
      `<title>Start</title><link rel="icon" href="favicon.png">`,
    ),
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: "Start", faviconUrl: urlOf("www.docs.example.com", "/en/favicon.png") },
  });
});

test("readLinkPage gives a deadline to the request of a page", async () => {
  const url = urlOf("docs.example.com", "/start");
  const signals: unknown[] = [];

  await readLinkPage(url, async (input, init) => {
    signals.push(init?.signal);
    return fetchPage(input, init);
  });

  expect(signals).toEqual([expect.any(AbortSignal)]);
});

test("readLinkPage leaves out the title of a page of another site, which signs in", async () => {
  const url = urlOf("docs.example.com", "/start");
  const signInUrl = urlOf("accounts.example.com", "/sign-in");

  const reading = await readPage(url, {
    [url]: redirectTo(signInUrl),
    [signInUrl]: answerHtml(`<title>Sign in</title><link rel="icon" href="/favicon.png">`),
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: null, faviconUrl: urlOf("accounts.example.com", "/favicon.png") },
  });
});

test("readLinkPage gives up on a link that never stops redirecting", async () => {
  const url = urlOf("docs.example.com", "/start");

  const reading = await readPage(url, { [url]: redirectTo(url) });

  expect(reading).toEqual({ status: "unreachable" });
});

test("readLinkPage reads the favicon of the error page of a site that refuses the page", async () => {
  const url = urlOf("docs.example.com", "/start");

  const reading = await readPage(url, {
    [url]: answerHtml(`<title>Page not found</title><link rel="icon" href="/favicon.png">`, 404),
  });

  expect(reading).toEqual({
    status: "refused",
    page: { title: null, faviconUrl: urlOf("docs.example.com", "/favicon.png") },
  });
});

test("readLinkPage falls back on the favicon.ico of the site for a page that is not HTML", async () => {
  const url = urlOf("docs.example.com", "/files/report.pdf");

  const reading = await readPage(url, {
    [url]: {
      status: 200,
      headers: { "content-type": "application/pdf" },
      body: "<title>Not a page</title>",
    },
  });

  expect(reading).toEqual({
    status: "read",
    page: { title: null, faviconUrl: urlOf("docs.example.com", "/favicon.ico") },
  });
});

test.each(["127.0.0.1", "localhost"])(
  "readLinkPage does not ask for a page of %s, on a private network",
  async (hostname) => {
    const reading = await readPage(urlOf(hostname, "/tasks"), {});

    expect(reading).toEqual({ status: "unreachable" });
    expect(requestedUrls).toEqual([]);
  },
);

test.each(["127.0.0.1", "localhost"])(
  "readLinkPage does not follow a redirect to %s, on a private network",
  async (hostname) => {
    const url = urlOf("docs.example.com", "/start");

    const reading = await readPage(url, { [url]: redirectTo(urlOf(hostname, "/restart")) });

    expect(reading).toEqual({ status: "unreachable" });
    expect(requestedUrls).toEqual([url]);
  },
);

test("readLinkPage leaves out a favicon of a private network", async () => {
  const url = urlOf("docs.example.com", "/start");

  const reading = await readPage(url, {
    [url]: answerHtml(`
      <link rel="icon" href="http://192.168.1.1/restart" type="image/svg+xml">
      <link rel="icon" href="/favicon-32.png" sizes="32x32">
    `),
  });

  expect(reading).toMatchObject({
    page: { faviconUrl: urlOf("docs.example.com", "/favicon-32.png") },
  });
});

test("readLinkPage falls back on the favicon.ico of the site when every favicon is private", async () => {
  const url = urlOf("docs.example.com", "/start");

  const reading = await readPage(url, {
    [url]: answerHtml(`<link rel="icon" href="https://intranet.example.com/icon.png">`),
  });

  expect(reading).toMatchObject({
    page: { faviconUrl: urlOf("docs.example.com", "/favicon.ico") },
  });
});

test.each([
  ["cannot be reached", new TypeError("fetch failed")],
  ["does not answer in time", new DOMException("The operation timed out", "TimeoutError")],
])("readLinkPage tells when the site %s", async (_failure, error) => {
  const reading = await readLinkPage(LINK_URL, async () => {
    throw error;
  });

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
  { status: "refused", page: { title: null, faviconUrl: "https://docs.example.com/favicon.ico" } },
])("createLinkPageReader asks again for a page that was $status", async (failedReading) => {
  const { readKeptPage, readUrls } = createCountingReader([failedReading, readingTitled("Start")]);

  const firstReading = await readKeptPage(LINK_URL);
  const secondReading = await readKeptPage(LINK_URL);

  expect(firstReading).toEqual(failedReading);
  expect(secondReading).toEqual(readingTitled("Start"));
  expect(readUrls).toEqual([LINK_URL, LINK_URL]);
});
