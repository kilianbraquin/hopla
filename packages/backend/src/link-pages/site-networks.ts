import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

// Where a site is: on the web, on a private network (the machine of the backend included), or
// nowhere, when its name leads to no address.
export type SiteNetwork = "public" | "private" | "notFound";

type HostnameLookup = (hostname: string, options: { all: true }) => Promise<{ address: string }[]>;

const UNRESOLVED_HOSTNAME_ERROR_CODES = ["ENOTFOUND", "EAI_AGAIN"];

// The ranges that the IANA registries of special-purpose addresses give to the machine itself
// and to the networks the web does not reach, each with the RFC that reserves it.
// 198.18.0.0/15 (RFC 2544) is left out: some VPNs and proxies give its addresses to public sites.
const PRIVATE_SUBNETS = [
  { network: "0.0.0.0", prefix: 8, family: "ipv4" }, // this network (RFC 791)
  { network: "10.0.0.0", prefix: 8, family: "ipv4" }, // private (RFC 1918)
  { network: "100.64.0.0", prefix: 10, family: "ipv4" }, // shared by a provider (RFC 6598)
  { network: "127.0.0.0", prefix: 8, family: "ipv4" }, // loopback (RFC 1122)
  { network: "169.254.0.0", prefix: 16, family: "ipv4" }, // link-local (RFC 3927)
  { network: "172.16.0.0", prefix: 12, family: "ipv4" }, // private (RFC 1918)
  { network: "192.0.0.0", prefix: 24, family: "ipv4" }, // protocol assignments (RFC 6890)
  { network: "192.168.0.0", prefix: 16, family: "ipv4" }, // private (RFC 1918)
  { network: "240.0.0.0", prefix: 4, family: "ipv4" }, // reserved (RFC 1112)
  // unspecified, loopback and the deprecated IPv4-compatible addresses (RFC 4291)
  { network: "::", prefix: 96, family: "ipv6" },
  { network: "::ffff:0:0:0", prefix: 96, family: "ipv6" }, // IPv4-translated (RFC 2765)
  { network: "64:ff9b:1::", prefix: 48, family: "ipv6" }, // NAT64 of a private network (RFC 8215)
  { network: "2001::", prefix: 32, family: "ipv6" }, // Teredo (RFC 4380)
  { network: "2002::", prefix: 16, family: "ipv6" }, // 6to4, deprecated (RFC 7526)
  { network: "fc00::", prefix: 7, family: "ipv6" }, // unique local (RFC 4193)
  { network: "fe80::", prefix: 10, family: "ipv6" }, // link-local (RFC 4291)
  { network: "fec0::", prefix: 10, family: "ipv6" }, // site-local, deprecated (RFC 3879)
] as const;

// NAT64 (RFC 6052) writes an IPv4 address in the last 32 bits of this prefix. Its public
// addresses are not refused: a network without IPv4 reaches the sites that only have IPv4 there.
const NAT64_PREFIX = "64:ff9b::";
const NAT64_PREFIX_LENGTH = 96;

const privateAddresses = new BlockList();
for (const { network, prefix, family } of PRIVATE_SUBNETS) {
  privateAddresses.addSubnet(network, prefix, family);
  if (family === "ipv4") {
    privateAddresses.addSubnet(`${NAT64_PREFIX}${network}`, NAT64_PREFIX_LENGTH + prefix, "ipv6");
  }
}

export function isPrivateAddress(address: string): boolean {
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
export async function lookUpPublicHostname(
  hostname: string,
  lookUpHostname: HostnameLookup = lookup,
): Promise<LookupAddress[]> {
  const addresses = await lookUpHostname(hostname, { all: true });
  if (addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error(`The name ${hostname} leads to a private network`);
  }
  return addresses.map(({ address }) => ({ address, family: isIP(address) }));
}
