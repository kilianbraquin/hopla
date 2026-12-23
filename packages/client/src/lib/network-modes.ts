// A request that has the backend ask a third party waits for the network: it would fail without
// one, and a failed read would replace what the cache holds.
export const THIRD_PARTY_NETWORK_MODE = "online";
