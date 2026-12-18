export function requireEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === "") {
    throw new Error(`${name} is not set`);
  }
  return value;
}

export function requireBackendPort(): number {
  const port = Number(requireEnvironmentVariable("HOPLA_PORT"));
  if (!Number.isInteger(port)) {
    throw new Error("HOPLA_PORT is not an integer");
  }
  return port;
}
