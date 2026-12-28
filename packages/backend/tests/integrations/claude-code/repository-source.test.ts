import { expect, test } from "vitest";
import { createClaudeCodeRepositorySource } from "../../../src/integrations/claude-code/repository-source.ts";

function readRepositoriesOfState(state: string | undefined) {
  return createClaudeCodeRepositorySource(async () => state).readRepositories();
}

test("the repository source of Claude Code returns every folder of its state under its GitHub repository, in the order of the state", async () => {
  const repositories = await readRepositoriesOfState(
    JSON.stringify({
      numStartups: 12,
      githubRepoPaths: {
        "sam/player": ["/Users/sam/Repos/player", "/Users/sam/Old/player"],
        "sam/landing": ["/Users/sam/Repos/landing"],
      },
    }),
  );

  expect(repositories).toEqual([
    { name: "sam/player", path: "/Users/sam/Repos/player" },
    { name: "sam/player", path: "/Users/sam/Old/player" },
    { name: "sam/landing", path: "/Users/sam/Repos/landing" },
  ]);
});

test("the repository source of Claude Code returns the projects of its state after its GitHub repositories, each named by its folder", async () => {
  const repositories = await readRepositoriesOfState(
    JSON.stringify({
      githubRepoPaths: { "sam/player": ["/Users/sam/Repos/player"] },
      projects: {
        "/Users/sam/Repos/notes": { allowedTools: [] },
        "/Users/sam/Repos/player": { allowedTools: [] },
      },
    }),
  );

  expect(repositories).toEqual([
    { name: "sam/player", path: "/Users/sam/Repos/player" },
    { name: "notes", path: "/Users/sam/Repos/notes" },
    { name: "player", path: "/Users/sam/Repos/player" },
  ]);
});

test("the repository source of Claude Code returns no repository while Claude Code has no state or knows no folder", async () => {
  expect(await readRepositoriesOfState(undefined)).toEqual([]);
  expect(await readRepositoriesOfState(JSON.stringify({ numStartups: 1 }))).toEqual([]);
});

test("the repository source of Claude Code throws for a state it does not expect", async () => {
  const statesWithPathsAlone = [
    { githubRepoPaths: ["/Users/sam/Repos/player"] },
    { projects: ["/Users/sam/Repos/player"] },
  ];

  for (const state of statesWithPathsAlone) {
    await expect(readRepositoriesOfState(JSON.stringify(state))).rejects.toThrow();
  }
});
