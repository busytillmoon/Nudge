export function debug(...args: unknown[]) {
  if (process.env.NODE_ENV === "development") {
    console.log("[Auth]", ...args);
  }
}
