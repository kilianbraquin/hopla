import { expect, test } from "vitest";
import { isInHomebrewCellar, isNewerVersion, IS_INSTALLED_WITH_HOMEBREW } from "../src/version.ts";

test("the folder of a release in the cellar of Homebrew is in the cellar", () => {
  expect(isInHomebrewCellar("/opt/homebrew/Cellar/hopla/1.7.0/libexec/packages/backend/src")).toBe(
    true,
  );
  expect(isInHomebrewCellar("/usr/local/Cellar/hopla/1.7.0/libexec/packages/backend/src")).toBe(
    true,
  );
});

test("the folder of a checkout is not in the cellar of Homebrew", () => {
  expect(isInHomebrewCellar("/Users/someone/Projects/hopla/packages/backend/src")).toBe(false);
  expect(IS_INSTALLED_WITH_HOMEBREW).toBe(false);
});

test("a version is newer than the ones of a lower major, minor or patch", () => {
  expect(isNewerVersion("2.0.0", "1.9.9")).toBe(true);
  expect(isNewerVersion("1.8.0", "1.7.3")).toBe(true);
  expect(isNewerVersion("1.7.1", "1.7.0")).toBe(true);
});

test("a version compares each of its parts as a number", () => {
  expect(isNewerVersion("1.10.0", "1.9.0")).toBe(true);
  expect(isNewerVersion("1.9.0", "1.10.0")).toBe(false);
});

test("a version is not newer than itself or than a later one", () => {
  expect(isNewerVersion("1.7.0", "1.7.0")).toBe(false);
  expect(isNewerVersion("1.7.0", "1.8.0")).toBe(false);
});

test("a version that is not of the form major.minor.patch cannot be compared", () => {
  expect(() => isNewerVersion("1.8.0-beta.1", "1.7.0")).toThrow(
    '"1.8.0-beta.1" is not a version of the form major.minor.patch',
  );
});
