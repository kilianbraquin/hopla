import type { LookupAddress } from "node:dns";
import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";

type HostnameLookup = (hostname: string, options: { all: true }) => Promise<LookupAddress[]>;

const UNRESOLVED_HOSTNAME_ERROR_CODES = ["ENOTFOUND", "EAI_AGAIN"];

// The ranges that the IANA registries of special-purpose addresses give to the machine itself
// and to the networks the web does not reach, each with the RFC that reserves it.
// 198.18.0.0/15 (RFC 2544) is left out: some VPNs and proxies give its addresses to public sites.
// An IPv6 range is listed only when PUBLIC_IPV6_SUBNETS holds it: any other one is refused already.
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
  { network: "2001::", prefix: 32, family: "ipv6" }, // Teredo (RFC 4380)
  { network: "2002::", prefix: 16, family: "ipv6" }, // 6to4, deprecated (RFC 7526)
] as const;

// NAT64 (RFC 6052) writes an IPv4 address in the last 32 bits of this prefix. Its public
// addresses are not refused: a network without IPv4 reaches the sites that only have IPv4 there.
const NAT64_PREFIX = "64:ff9b::";
const NAT64_PREFIX_LENGTH = 96;

// The only IPv6 addresses that lead to the web, but for the private ones among them: a range that
// is not listed here is refused, where a list of the private ranges would accept a missing one.
const PUBLIC_IPV6_SUBNETS = [
  { network: "2000::", prefix: 3 }, // global unicast (RFC 4291)
  { network: "::ffff:0:0", prefix: 96 }, // IPv4-mapped (RFC 4291)
  { network: NAT64_PREFIX, prefix: NAT64_PREFIX_LENGTH },
];

const privateAddresses = new BlockList();
for (const { network, prefix, family } of PRIVATE_SUBNETS) {
  privateAddresses.addSubnet(network, prefix, family);
  if (family === "ipv4") {
    privateAddresses.addSubnet(`${NAT64_PREFIX}${network}`, NAT64_PREFIX_LENGTH + prefix, "ipv6");
  }
}

const publicIpv6Addresses = new BlockList();
for (const { network, prefix } of PUBLIC_IPV6_SUBNETS) {
  publicIpv6Addresses.addSubnet(network, prefix, "ipv6");
}

export function isPrivateAddress(address: string): boolean {
  if (isIP(address) === 6) {
    return !publicIpv6Addresses.check(address, "ipv6") || privateAddresses.check(address, "ipv6");
  }
  return privateAddresses.check(address, "ipv4");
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
export async function isOnPublicNetwork(
  url: URL,
  lookUpHostname: HostnameLookup = lookup,
): Promise<boolean> {
  const hostname = hostnameWithoutBrackets(url);
  const addresses =
    isIP(hostname) === 0 ? await resolveHostname(hostname, lookUpHostname) : [hostname];
  return addresses.length > 0 && !addresses.some(isPrivateAddress);
}

// The lookup of a connection, which opens one of the addresses it returns: a name checked before
// the connection could lead to another address once it opens.
export async function lookUpPublicHostname(
  hostname: string,
  lookUpHostname: HostnameLookup = lookup,
): Promise<LookupAddress[]> {
  const addresses = await lookUpHostname(hostname, { all: true });
  if (addresses.some(({ address }) => isPrivateAddress(address))) {
    throw new Error(`The name ${hostname} leads to a private network`);
  }
  return addresses;
}
