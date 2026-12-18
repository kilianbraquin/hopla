import { BACKEND_HOSTNAME, startBackend } from "./backend.ts";
import { openInBrowser } from "./browser/open.ts";
import { requireBackendPort } from "./environment.ts";

const [command] = process.argv.slice(2);
if (command === undefined) {
  await startBackend();
} else if (command === "open") {
  await openInBrowser(`http://${BACKEND_HOSTNAME}:${requireBackendPort()}`);
} else {
  throw new Error(`"${command}" is not a command of hopla: run it alone or with "open"`);
}
