import type { LookupOptions } from "node:dns";
import { lookup } from "node:dns/promises";
import { BlockList, isIP, type LookupFunction } from "node:net";
import { callbackify } from "node:util";

// Where a site is: on the web, on a private network (the machine of the backend included), or
// nowhere, when its name leads to no address.
export type SiteNetwork = "public" | "private" | "notFound";

type HostnameLookup = (hostname: string, options: { all: true }) => Promise<{ address: string }[]>;

const UNRESOLVED_HOSTNAME_ERROR_CODES = ["ENOTFOUND", "EAI_AGAIN"];

// The ranges that the IANA registries of special-purpose addresses give to the machine itself
// and to the networks the web does not reach, each with the RFC that reserves it.
const PRIVATE_SUBNETS = [
  { network: "0.0.0.0", prefix: 8, family: "ipv4" }, // this network (RFC 791)
  { network: "10.0.0.0", prefix: 8, family: "ipv4" }, // private (RFC 1918)
  { network: "100.64.0.0", prefix: 10, family: "ipv4" }, // shared by a provider (RFC 6598)
  { network: "127.0.0.0", prefix: 8, family: "ipv4" }, // loopback (RFC 1122)
  { network: "169.254.0.0", prefix: 16, family: "ipv4" }, // link-local (RFC 3927)
  { network: "172.16.0.0", prefix: 12, family: "ipv4" }, // private (RFC 1918)
  { network: "192.168.0.0", prefix: 16, family: "ipv4" }, // private (RFC 1918)
  { network: "::", prefix: 128, family: "ipv6" }, // unspecified (RFC 4291)
  { network: "::1", prefix: 128, family: "ipv6" }, // loopback (RFC 4291)
  { network: "fc00::", prefix: 7, family: "ipv6" }, // unique local (RFC 4193)
  { network: "fe80::", prefix: 10, family: "ipv6" }, // link-local (RFC 4291)
] as const;

const privateAddresses = new BlockList();
for (const { network, prefix, family } of PRIVATE_SUBNETS) {
  privateAddresses.addSubnet(network, prefix, family);
}

function isPrivateAddress(address: string): boolean {
  return privateAddresses.check(address, isIP(address) === 6 ? "ipv6" : "ipv4");
}

function isUnresolvedHostnameError(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    UNRESOLVED_HOSTNAME_ERROR_CODES.includes(error.code)
  );
}

async function resolveHostname(
  hostname: string,
  lookUpHostname: HostnameLookup,
): Promise<string[]> {
  try {
    const addresses = await lookUpHostname(hostname, { all: true });
    return addresses.map(({ address }) => address);
  } catch (error) {
    if (isUnresolvedHostnameError(error)) {
      return [];
    }
    throw error;
  }
}

// A URL writes an IPv6 address between brackets.
function hostnameWithoutBrackets({ hostname }: URL): string {
  return hostname.startsWith("[") ? hostname.slice(1, -1) : hostname;
}

// A name that leads to several addresses is private as soon as one of them is: the request
// may reach any of them.
export async function findSiteNetwork(
  url: URL,
  lookUpHostname: HostnameLookup = lookup,
): Promise<SiteNetwork> {
  const hostname = hostnameWithoutBrackets(url);
  const addresses =
    isIP(hostname) === 0 ? await resolveHostname(hostname, lookUpHostname) : [hostname];
  if (addresses.length === 0) {
    return "notFound";
  }
  return addresses.some(isPrivateAddress) ? "private" : "public";
}

// The lookup of a connection, which opens one of the addresses it returns: a name whose DNS
// changes its answer after findSiteNetwork still cannot lead the request to a private network.
export function createPublicHostnameLookup(
  lookUpHostname: HostnameLookup = lookup,
): LookupFunction {
  return callbackify(async (hostname: string, _options: LookupOptions) => {
    const addresses = await lookUpHostname(hostname, { all: true });
    if (addresses.some(({ address }) => isPrivateAddress(address))) {
      throw new Error(`The name ${hostname} leads to a private network`);
    }
    return addresses.map(({ address }) => ({ address, family: isIP(address) }));
  });
}
