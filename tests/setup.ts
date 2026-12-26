import { afterEach, beforeEach, vi } from "vitest";

// Any request a test does not mock fails, so tests can never reach a paid API.
beforeEach(() => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (input: RequestInfo | URL) => {
      throw new Error(`Unmocked network request: ${String(input)}`);
    })
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
