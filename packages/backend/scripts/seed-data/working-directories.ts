import { homedir } from "node:os";
import { join } from "node:path";

const PROJECTS_FOLDER = join(homedir(), "Projects");

function repository(name: string): string {
  return join(PROJECTS_FOLDER, name);
}

export const workingDirectoriesByProjectName: Record<string, string[]> = {
  Storefront: [repository("storefront"), repository("api-client")],
  "Mobile app": [
    repository("mobile-app"),
    repository("api-client"),
    repository("mobile-app-legacy"),
  ],
  "Back office": [repository("back-office")],
};
