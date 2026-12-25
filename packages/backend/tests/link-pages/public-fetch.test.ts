import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, test } from "vitest";
import { readLinkPage } from "../../src/link-pages/link-pages.ts";
import { createPublicFetch } from "../../src/link-pages/public-fetch.ts";

let server: Server;
let requestedHosts: (string | undefined)[];
let port: number;

beforeEach(async () => {
  requestedHosts = [];
  server = createServer((request, response) => {
    requestedHosts.push(request.headers.host);
    response.setHeader("content-type", "text/html");
    response.end("<head><title>Router</title></head>");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  ({ port } = server.address() as AddressInfo);
});

afterEach(() => {
  server.closeAllConnections();
  server.close();
});

test("createPublicFetch connects to the address that its lookup returns", async () => {
  const reading = await readLinkPage(
    `http://docs.example.com:${port}/`,
    createPublicFetch(async () => [{ address: "127.0.0.1", family: 4 }]),
    async () => "public",
  );

  expect(reading).toMatchObject({ status: "read", page: { title: "Router" } });
  expect(requestedHosts).toEqual([`docs.example.com:${port}`]);
});

test.each(["127.0.0.1", "[::1]", "[::ffff:127.0.0.1]"])(
  "createPublicFetch refuses to connect to %s, a private address",
  async (address) => {
    await expect(createPublicFetch()(`http://${address}:${port}/`)).rejects.toMatchObject({
      cause: { message: expect.stringContaining("is on a private network") },
    });
    expect(requestedHosts).toEqual([]);
  },
);

test("readLinkPage does not reach a private network when a name leads there after its check", async () => {
  const reading = await readLinkPage(`http://localhost:${port}/`, undefined, async () => "public");

  expect(reading).toEqual({ status: "unreachable" });
  expect(requestedHosts).toEqual([]);
});
