import type { LookupFunction } from "node:net";
import { Agent, fetch as undiciFetch } from "undici";
import { createPublicHostnameLookup } from "./site-networks.ts";

// The fetch of undici and not the one of Node, whose version of undici may not work with this
// Agent. Both follow the same standard, but their types cannot be assigned to one another.
const standardFetch = undiciFetch as unknown as typeof fetch;

// A connection to an address looks up nothing: findSiteNetwork refuses the private ones.
export function createPublicFetch(
  lookUpPublicHostname: LookupFunction = createPublicHostnameLookup(),
): typeof fetch {
  const dispatcher = new Agent({ connect: { lookup: lookUpPublicHostname } });
  return (input, init) => standardFetch(input, { ...init, dispatcher } as RequestInit);
}
