import { createServer, type Server } from "node:http";
import type { AddressInfo, LookupFunction } from "node:net";
import { afterEach, beforeEach, expect, test } from "vitest";
import { readLinkPage } from "../../src/link-pages/link-pages.ts";
import { createPublicFetch } from "../../src/link-pages/public-fetch.ts";
import { createPublicHostnameLookup } from "../../src/link-pages/site-networks.ts";

let server: Server;
let requestedHosts: (string | undefined)[];
let linkUrl: string;

beforeEach(async () => {
  requestedHosts = [];
  server = createServer((request, response) => {
    requestedHosts.push(request.headers.host);
    response.setHeader("content-type", "text/html");
    response.end("<head><title>Router</title></head>");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  linkUrl = `http://docs.example.com:${(server.address() as AddressInfo).port}/`;
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
});

const lookUpServer: LookupFunction = (_hostname, _options, callback) => {
  callback(null, [{ address: "127.0.0.1", family: 4 }]);
};

test("createPublicFetch connects to the address that its lookup returns", async () => {
  const reading = await readLinkPage(
    linkUrl,
    createPublicFetch(lookUpServer),
    async () => "public",
  );

  expect(reading).toMatchObject({ status: "read", page: { title: "Router" } });
  expect(requestedHosts).toEqual([new URL(linkUrl).host]);
});

test("readLinkPage does not reach a private network when the DNS changes its answer", async () => {
  const lookUpPublicHostname = createPublicHostnameLookup(async () => [{ address: "127.0.0.1" }]);

  const reading = await readLinkPage(
    linkUrl,
    createPublicFetch(lookUpPublicHostname),
    async () => "public",
  );

  expect(reading).toEqual({ status: "unreachable" });
  expect(requestedHosts).toEqual([]);
});
