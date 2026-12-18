import { expect, test, vi } from "vitest";

const sdk = vi.hoisted(() => ({ isLoaded: false }));

vi.mock("@anthropic-ai/claude-agent-sdk", () => {
  sdk.isLoaded = true;
  return {};
});

test("the Claude Agent SDK is not loaded with the application", async () => {
  await import("../../../src/app.ts");

  expect(sdk.isLoaded).toBe(false);
});
