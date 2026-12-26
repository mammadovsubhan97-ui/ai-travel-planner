type JsonBody =
  | { ok: true; data: unknown }
  | { ok: false; status: number; message: string };

/**
 * Reads a JSON request body after checking its type and size.
 *
 * Requiring application/json also stops other websites from posting here
 * from a visitor's browser, because that content type needs a CORS preflight.
 */
export async function readJsonBody(
  request: Request,
  maxBytes: number
): Promise<JsonBody> {
  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    return {
      ok: false,
      status: 415,
      message: "The request must be sent as JSON.",
    };
  }

  const tooLarge: JsonBody = {
    ok: false,
    status: 413,
    message: "The request is too large.",
  };

  if (Number(request.headers.get("content-length")) > maxBytes) {
    return tooLarge;
  }

  const text = await request.text();

  if (new TextEncoder().encode(text).length > maxBytes) {
    return tooLarge;
  }

  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return {
      ok: false,
      status: 400,
      message: "The request is not valid JSON.",
    };
  }
}

/**
 * Identifies the caller by IP address. Vercel sets x-forwarded-for itself, so
 * visitors cannot forge it there. Other hosts must do the same.
 */
export function getClientKey(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown"
  );
}

type RateLimitOptions = {
  limit: number;
  windowMs: number;
};

const MAX_TRACKED_KEYS = 5000;

/**
 * Creates a fixed-window rate limiter. The returned function counts one
 * request and gives the number of seconds to wait, or 0 when it is allowed.
 *
 * Counts are kept in memory, so each server instance has its own and they
 * reset when it restarts. Pair this with a rate limit at the host.
 */
export function createRateLimiter({ limit, windowMs }: RateLimitOptions) {
  const windows = new Map<string, { count: number; resetAt: number }>();

  return function check(key: string): number {
    const now = Date.now();
    const current = windows.get(key);

    if (current && current.resetAt > now) {
      if (current.count >= limit) {
        return Math.ceil((current.resetAt - now) / 1000);
      }

      current.count += 1;
      return 0;
    }

    if (windows.size >= MAX_TRACKED_KEYS) {
      for (const [trackedKey, tracked] of windows) {
        if (tracked.resetAt <= now) {
          windows.delete(trackedKey);
        }
      }

      // Still full of active windows: drop the oldest to bound memory use.
      if (windows.size >= MAX_TRACKED_KEYS) {
        windows.delete(windows.keys().next().value!);
      }
    }

    windows.delete(key);
    windows.set(key, { count: 1, resetAt: now + windowMs });
    return 0;
  };
}
