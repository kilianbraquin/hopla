export const TESTED_NODE_MAJOR = 26;

export function isTestedNodeVersion(nodeVersion: string): boolean {
  const [major] = nodeVersion.split(".");
  return Number(major) === TESTED_NODE_MAJOR;
}
