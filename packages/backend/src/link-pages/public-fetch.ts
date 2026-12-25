import type { LookupAddress, LookupOptions } from "node:dns";
import { callbackify } from "node:util";
import { Agent, buildConnector, fetch as undiciFetch } from "undici";
import { isPrivateAddress, lookUpPublicHostname } from "./site-networks.ts";

// The fetch of undici and not the one of Node, whose version of undici may not work with this
// Agent.
export function createPublicFetch(
  lookUpHostname: (hostname: string) => Promise<LookupAddress[]> = lookUpPublicHostname,
): typeof fetch {
  const lookup = callbackify((hostname: string, _options: LookupOptions) =>
    lookUpHostname(hostname),
  );
  const openConnection = buildConnector({ lookup });
  const dispatcher = new Agent({
    connect(options, callback) {
      // A connection to an address looks up nothing.
      if (isPrivateAddress(options.hostname)) {
        callback(new Error(`The address ${options.hostname} is on a private network`), null);
        return;
      }
      openConnection(options, callback);
    },
  });
  const publicFetch: typeof undiciFetch = (input, init) =>
    undiciFetch(input, { ...init, dispatcher });
  // Both fetch follow the same standard, but their types cannot be assigned to one another.
  return publicFetch as unknown as typeof fetch;
}
