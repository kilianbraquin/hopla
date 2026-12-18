import { expect, test } from "vitest";
import { findSiteNetwork } from "../../src/link-pages/site-networks.ts";

function resolveTo(...addresses: string[]) {
  return async () => addresses;
}

async function refuseToResolve(hostname: string): Promise<string[]> {
  throw new Error(`The name ${hostname} was resolved although it is an address`);
}

test.each([
  "http://127.0.0.1:2282/tasks",
  "http://127.8.9.10/",
  "http://0.0.0.0/",
  "http://10.1.2.3/",
  "http://100.64.0.1/",
  "http://169.254.169.254/latest/meta-data",
  "http://172.16.0.1/",
  "http://172.31.255.255/",
  "http://192.168.1.1/",
  "http://2130706433/",
  "http://0x7f.1/",
  "http://[::1]:2282/",
  "http://[::]/",
  "http://[fd12:3456:789a::1]/",
  "http://[fe80::1]/",
  "http://[::ffff:192.168.1.1]/",
])("findSiteNetwork tells that the address of %s is private", async (url) => {
  expect(await findSiteNetwork(new URL(url), refuseToResolve)).toBe("private");
});

test.each([
  "https://93.184.215.14/",
  "http://172.32.0.1/",
  "http://100.128.0.1/",
  "https://[2606:2800:21f:cb07:6820:80da:af6b:8b2c]/",
])("findSiteNetwork tells that the address of %s is public", async (url) => {
  expect(await findSiteNetwork(new URL(url), refuseToResolve)).toBe("public");
});

test("findSiteNetwork resolves the name of the site", async () => {
  const resolvedHostnames: string[] = [];

  const network = await findSiteNetwork(
    new URL("https://docs.example.com:8443/start"),
    async (hostname) => {
      resolvedHostnames.push(hostname);
      return ["93.184.215.14", "2606:2800:21f:cb07:6820:80da:af6b:8b2c"];
    },
  );

  expect(network).toBe("public");
  expect(resolvedHostnames).toEqual(["docs.example.com"]);
});

test.each([["127.0.0.1"], ["::1"], ["192.168.1.20"], ["93.184.215.14", "10.0.0.5"]])(
  "findSiteNetwork tells that a name is private when it leads to %s",
  async (...addresses) => {
    const network = await findSiteNetwork(
      new URL("https://intranet.example.com/"),
      resolveTo(...addresses),
    );

    expect(network).toBe("private");
  },
);

test("findSiteNetwork finds no network for a name that leads to no address", async () => {
  const network = await findSiteNetwork(new URL("https://nowhere.example.com/"), resolveTo());

  expect(network).toBe("notFound");
});

test("findSiteNetwork finds localhost on the machine of the backend", async () => {
  expect(await findSiteNetwork(new URL("http://localhost:2282/"))).toBe("private");
});

test("findSiteNetwork finds no network for a name that does not exist", async () => {
  expect(await findSiteNetwork(new URL("https://nowhere.invalid/"))).toBe("notFound");
});
