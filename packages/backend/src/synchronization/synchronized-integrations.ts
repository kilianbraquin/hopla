import { createSynchronizedGithub } from "../integrations/github/synchronized-integration.ts";
import { createSynchronizedJira } from "../integrations/jira/synchronized-integration.ts";

export const SYNCHRONIZED_INTEGRATIONS = [createSynchronizedGithub(), createSynchronizedJira()];
