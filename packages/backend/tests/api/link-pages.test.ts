import { beforeEach, expect, test } from "vitest";
import { createLinkPageRoutes } from "../../src/api/link-page-routes.ts";
import type { LinkPage, LinkPageReading } from "../../src/link-pages/link-pages.ts";

const LINK_URL = "https://docs.example.com/guides/start?tab=install";
const PAGE: LinkPage = {
  title: "Getting started | Example Docs",
  faviconUrl: "https://docs.example.com/favicon.svg",
};

let linkPageReading: LinkPageReading;
let readUrls: string[];

async function getLinkPageResponse(query: string): Promise<Response> {
  const routes = createLinkPageRoutes(async (url) => {
    readUrls.push(url);
    return linkPageReading;
  });
  return routes.request(`/link-pages${query}`);
}

beforeEach(() => {
  linkPageReading = { status: "read", page: PAGE };
  readUrls = [];
});

test("GET /link-pages returns the title and the favicon of the page of the link", async () => {
  const response = await getLinkPageResponse(`?url=${encodeURIComponent(LINK_URL)}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(PAGE);
  expect(readUrls).toEqual([LINK_URL]);
});

test("GET /link-pages returns the favicon of a site that refuses the page", async () => {
  const refusedPage = { title: null, faviconUrl: "https://docs.example.com/favicon.ico" };
  linkPageReading = { status: "refused", page: refusedPage };

  const response = await getLinkPageResponse(`?url=${encodeURIComponent(LINK_URL)}`);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual(refusedPage);
});

test("GET /link-pages answers 404 for a link that leads to a private network", async () => {
  linkPageReading = { status: "private" };

  const response = await getLinkPageResponse("?url=http%3A%2F%2F192.168.1.1%2F");

  expect(response.status).toBe(404);
  expect(await response.json()).toEqual({
    error: "The link http://192.168.1.1/ leads to a private network",
  });
});

test("GET /link-pages answers 502 while the site cannot be reached", async () => {
  linkPageReading = { status: "unreachable" };

  const response = await getLinkPageResponse(`?url=${encodeURIComponent(LINK_URL)}`);

  expect(response.status).toBe(502);
  expect(await response.json()).toEqual({ status: "unreachable" });
});

test.each([
  "",
  "?url=docs.example.com",
  "?url=mailto%3Aada%40example.com",
  "?url=file%3A%2F%2F%2Fetc%2Fhosts",
  "?url=ftp%3A%2F%2Fexample.com",
])("GET /link-pages refuses the query %s, which holds no address of the web", async (query) => {
  const response = await getLinkPageResponse(query);

  expect(response.status).toBe(400);
  expect(readUrls).toEqual([]);
});
