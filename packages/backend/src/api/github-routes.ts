import { zValidator } from "@hono/zod-validator";
import { Hono } from "hono";
import { z } from "zod";
import { recordLinkObservationsOfPage } from "../actions/link-observations.ts";
import type { Database } from "../database/client.ts";
import { checkConnection, type GithubConnection } from "../integrations/github/connection.ts";
import {
  githubPullRequestReferenceSchema,
  readPullRequest,
  type GithubPullRequestReading,
  type GithubPullRequestReference,
} from "../integrations/github/pull-requests.ts";
import { GITHUB_HOST } from "../links/addresses.ts";
import { requireEnabledIntegration } from "./enabled-integration.ts";

const pullRequestParams = githubPullRequestReferenceSchema.extend({
  number: z.coerce.number().pipe(githubPullRequestReferenceSchema.shape.number),
});

type GithubReads = {
  checkConnection: () => Promise<GithubConnection>;
  readPullRequest: (reference: GithubPullRequestReference) => Promise<GithubPullRequestReading>;
};

export function createGithubRoutes(
  database: Database,
  github: GithubReads = { checkConnection, readPullRequest },
) {
  return new Hono()
    .use("/integrations/github/*", requireEnabledIntegration(database, "github"))
    .get("/integrations/github/connection", async (context) =>
      context.json(await github.checkConnection(), 200),
    )
    .get(
      "/integrations/github/pull-requests/:owner/:repository/:number",
      zValidator("param", pullRequestParams),
      async (context) => {
        const reference = context.req.valid("param");
        const { owner, repository, number } = reference;
        const reading = await github.readPullRequest(reference);
        if (reading.status === "found") {
          const { status, checksState } = reading.pullRequest;
          recordLinkObservationsOfPage(database, {
            url: `https://${GITHUB_HOST}/${owner}/${repository}/pull/${number}`,
            status: { service: "github", status },
            checks: checksState === null ? undefined : { service: "github", state: checksState },
          });
          return context.json(reading.pullRequest, 200);
        }
        if (reading.status === "notFound") {
          return context.json(
            {
              error: `GitHub has no pull request ${owner}/${repository}#${number} that the token of gh can see`,
            },
            404,
          );
        }
        return context.json({ status: reading.status }, 502);
      },
    );
}
