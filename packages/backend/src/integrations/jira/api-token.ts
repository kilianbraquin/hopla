import type { JiraConnection } from "../../actions/jira-connection.ts";
import {
  type KeychainItem,
  readKeychainPassword,
  type RunSecurity,
  writeKeychainPassword,
} from "../../keychain/passwords.ts";
import type { JiraCredentials } from "./requests.ts";

// The item is named after the site and the email the token was given with: the token of a
// connection is never read for another one.
function keychainItemOf({ site, email }: JiraConnection): KeychainItem {
  return { service: `hopla:jira:${site}`, account: email };
}

export async function readApiToken(
  connection: JiraConnection,
  runSecurity?: RunSecurity,
): Promise<string | undefined> {
  return readKeychainPassword(keychainItemOf(connection), runSecurity);
}

export async function writeApiToken(
  { apiToken, ...connection }: JiraCredentials,
  runSecurity?: RunSecurity,
): Promise<void> {
  await writeKeychainPassword(keychainItemOf(connection), apiToken, runSecurity);
}
