// A read of a third party through the backend waits for the network: it would fail without one,
// and its failure would replace what the cache holds.
export const THIRD_PARTY_NETWORK_MODE = "online";
