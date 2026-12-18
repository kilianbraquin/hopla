// fetch rejects with a TypeError when the site cannot be reached, and with a TimeoutError
// when the deadline of its signal passes.
export function isNetworkFailure(error: unknown): boolean {
  return (
    error instanceof TypeError || (error instanceof DOMException && error.name === "TimeoutError")
  );
}
