import { isIP } from "node:net";
import { expect, test } from "vitest";
import { findSiteNetwork, lookUpPublicHostname } from "../../src/link-pages/site-networks.ts";

function findAddresses(...addresses: string[]) {
  return async () => addresses.map((address) => ({ address, family: isIP(address) }));
}

function failWithCode(code: string) {
  return async () => {
    throw Object.assign(new Error(`The lookup failed with ${code}`), { code });
  };
}

async function refuseToLookUp(hostname: string): Promise<never> {
  throw new Error(`The name ${hostname} was looked up although it is an address`);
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
  "http://192.0.0.2/",
  "http://192.168.1.1/",
  "http://240.0.0.1/",
  "http://2130706433/",
  "http://0x7f.1/",
  "http://[::1]:2282/",
  "http://[::]/",
  "http://[fd12:3456:789a::1]/",
  "http://[fe80::1]/",
  "http://[fec0::1]/",
  "http://[::ffff:192.168.1.1]/",
  "http://[::127.0.0.1]/",
  "http://[::ffff:0:127.0.0.1]/",
  "http://[2001:0:7f00:1::1]/",
  "http://[2002:7f00:1::]/",
  "http://[64:ff9b::10.0.0.5]/",
  "http://[64:ff9b::192.168.1.1]/",
  "http://[64:ff9b:1::1]/",
])("findSiteNetwork tells that the address of %s is private", async (url) => {
  expect(await findSiteNetwork(new URL(url), refuseToLookUp)).toBe("private");
});

test.each([
  "https://93.184.215.14/",
  "http://172.32.0.1/",
  "http://100.128.0.1/",
  "http://192.0.1.1/",
  "https://[2001:4860:4860::8888]/",
  "https://[2606:2800:21f:cb07:6820:80da:af6b:8b2c]/",
  "https://[::ffff:93.184.215.14]/",
  "https://[64:ff9b::93.184.215.14]/",
])("findSiteNetwork tells that the address of %s is public", async (url) => {
  expect(await findSiteNetwork(new URL(url), refuseToLookUp)).toBe("public");
});

test("findSiteNetwork looks up the name of the site", async () => {
  const lookedUpHostnames: string[] = [];

  const network = await findSiteNetwork(
    new URL("https://docs.example.com:8443/start"),
    async (hostname) => {
      lookedUpHostnames.push(hostname);
      return [
        { address: "93.184.215.14", family: 4 },
        { address: "2606:2800:21f:cb07:6820:80da:af6b:8b2c", family: 6 },
      ];
    },
  );

  expect(network).toBe("public");
  expect(lookedUpHostnames).toEqual(["docs.example.com"]);
});

test.each([["127.0.0.1"], ["::1"], ["192.168.1.20"], ["93.184.215.14", "10.0.0.5"]])(
  "findSiteNetwork tells that a name is private when it leads to %s",
  async (...addresses) => {
    const network = await findSiteNetwork(
      new URL("https://intranet.example.com/"),
      findAddresses(...addresses),
    );

    expect(network).toBe("private");
  },
);

test("findSiteNetwork finds no network for a name that leads to no address", async () => {
  const network = await findSiteNetwork(new URL("https://nowhere.example.com/"), findAddresses());

  expect(network).toBe("notFound");
});

test("findSiteNetwork finds localhost on the machine of the backend", async () => {
  expect(await findSiteNetwork(new URL("http://localhost:2282/"))).toBe("private");
});

test.each(["ENOTFOUND", "EAI_AGAIN"])(
  "findSiteNetwork finds no network for a name whose lookup fails with %s",
  async (code) => {
    const network = await findSiteNetwork(
      new URL("https://nowhere.example.com/"),
      failWithCode(code),
    );

    expect(network).toBe("notFound");
  },
);

test("findSiteNetwork throws for a failure of the lookup that says nothing about the name", async () => {
  await expect(
    findSiteNetwork(new URL("https://docs.example.com/"), failWithCode("EMFILE")),
  ).rejects.toThrow("The lookup failed with EMFILE");
});

test("lookUpPublicHostname returns every address of a public name", async () => {
  const addresses = await lookUpPublicHostname(
    "docs.example.com",
    findAddresses("93.184.215.14", "2606:2800:21f:cb07:6820:80da:af6b:8b2c"),
  );

  expect(addresses).toEqual([
    { address: "93.184.215.14", family: 4 },
    { address: "2606:2800:21f:cb07:6820:80da:af6b:8b2c", family: 6 },
  ]);
});

test.each([["127.0.0.1"], ["::1"], ["93.184.215.14", "10.0.0.5"]])(
  "lookUpPublicHostname refuses a name that leads to %s",
  async (...addresses) => {
    await expect(
      lookUpPublicHostname("intranet.example.com", findAddresses(...addresses)),
    ).rejects.toThrow("The name intranet.example.com leads to a private network");
  },
);

test("lookUpPublicHostname fails as the lookup of the name does", async () => {
  await expect(
    lookUpPublicHostname("nowhere.example.com", failWithCode("ENOTFOUND")),
  ).rejects.toThrow("The lookup failed with ENOTFOUND");
});
