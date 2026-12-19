import { expect, test } from "vitest";
import { isTestedNodeVersion } from "../src/node-version.ts";

test("a version of the tested major of Node is a tested one", () => {
  expect(isTestedNodeVersion("26.11.1")).toBe(true);
});

test("a version of another major of Node is not a tested one", () => {
  expect(isTestedNodeVersion("27.0.0")).toBe(false);
  expect(isTestedNodeVersion("24.24.0")).toBe(false);
});

test("the version of Node that runs the tests is a tested one", () => {
  expect(isTestedNodeVersion(process.versions.node)).toBe(true);
});
