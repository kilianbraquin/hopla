import rootPackage from "../../../package.json" with { type: "json" };

export const HOPLA_VERSION = rootPackage.version;

// The launcher that the Homebrew formula writes runs the backend from the folder of its release
// in the cellar, where a checkout never is.
export const IS_INSTALLED_WITH_HOMEBREW = import.meta.dirname.includes("/Cellar/hopla/");

const VERSION_PATTERN = /^(\d+)\.(\d+)\.(\d+)$/;

function parseVersion(version: string): [number, number, number] {
  const match = VERSION_PATTERN.exec(version);
  if (match === null) {
    throw new Error(`"${version}" is not a version of the form major.minor.patch`);
  }
  const [, major, minor, patch] = match;
  return [Number(major), Number(minor), Number(patch)];
}

export function isNewerVersion(version: string, currentVersion: string): boolean {
  const [major, minor, patch] = parseVersion(version);
  const [currentMajor, currentMinor, currentPatch] = parseVersion(currentVersion);
  if (major !== currentMajor) {
    return major > currentMajor;
  }
  if (minor !== currentMinor) {
    return minor > currentMinor;
  }
  return patch > currentPatch;
}
