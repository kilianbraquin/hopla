import type { LookupAddress, LookupOptions } from "node:dns";
import { callbackify } from "node:util";
import { Agent, fetch as undiciFetch } from "undici";
import { lookUpPublicHostname } from "./site-networks.ts";

// The fetch of undici and not the one of Node, whose version of undici may not work with this
// Agent. A connection to an address looks up nothing: findSiteNetwork refuses the private ones.
export function createPublicFetch(
  lookUpHostname: (hostname: string) => Promise<LookupAddress[]> = lookUpPublicHostname,
): typeof fetch {
  const lookup = callbackify((hostname: string, _options: LookupOptions) =>
    lookUpHostname(hostname),
  );
  const dispatcher = new Agent({ connect: { lookup } });
  const publicFetch: typeof undiciFetch = (input, init) =>
    undiciFetch(input, { ...init, dispatcher });
  // Both fetch follow the same standard, but their types cannot be assigned to one another.
  return publicFetch as unknown as typeof fetch;
}
