// The backend runs on the machine of the browser: it answers without a network.
export const BACKEND_NETWORK_MODE = "always";

// What the backend asks a third party for waits for the network: a read that fails without one
// would take the place of the page the cache holds.
export const THIRD_PARTY_NETWORK_MODE = "online";
