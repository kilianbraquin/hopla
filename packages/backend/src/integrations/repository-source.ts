import type { IntegrationId } from "../actions/settings.ts";

export type Repository = { name: string; path: string };

// What an integration knows of the clones of the machine: it may still list a clone that was
// deleted or a folder that is not the root of one, which reading the repositories leaves out.
export type RepositorySource = {
  integrationId: IntegrationId;
  readRepositories: () => Promise<Repository[]>;
};
