import { execFile } from "node:child_process";
import { promisify } from "node:util";

const OPEN_EXECUTABLE = "/usr/bin/open";

export async function openInBrowser(address: string): Promise<void> {
  await promisify(execFile)(OPEN_EXECUTABLE, [address]);
}
