import { describe, expect, it, vi } from "vitest";
import { createRateLimiter, getClientKey } from "@/lib/api-guard";
import { TRAVEL_STYLES } from "@/lib/trip-limits";
import { parseTripRequest } from "@/lib/trip-request";
import { validTripRequest } from "./helpers";

const REQUIRED = "Please complete every field.";
const DAYS = "Please choose between 1 and 10 days for a detailed itinerary.";
const NUMBERS = "Please enter a valid budget and number of travelers.";

const messageFor = (overrides: Record<string, unknown>) => {
  const result = parseTripRequest({ ...validTripRequest, ...overrides });
  return result.ok ? "accepted" : result.message;
};

describe("trip request validation", () => {
  it("converts the form's text values and trims spaces", () => {
    expect(
      parseTripRequest({ ...validTripRequest, destination: "  Barcelona " })
    ).toEqual({
      ok: true,
      trip: {
        ...validTripRequest,
        destination: "Barcelona",
        days: 2,
        budget: 3000,
        travelers: 2,
      },
    });
  });

  it("accepts every travel style offered by the form", () => {
    for (const travelStyle of TRAVEL_STYLES) {
      expect(messageFor({ travelStyle })).toBe("accepted");
    }
  });

  it.each(Object.keys(validTripRequest))("requires %s", (field) => {
    expect(messageFor({ [field]: undefined })).toBe(REQUIRED);
    expect(messageFor({ [field]: "" })).toBe(REQUIRED);
    expect(messageFor({ [field]: null })).toBe(REQUIRED);
  });

  it.each([
    ["days", "0", DAYS],
    ["days", "11", DAYS],
    ["days", "2.5", DAYS],
    ["days", "two", DAYS],
    ["budget", "0", NUMBERS],
    ["budget", "-5", NUMBERS],
    ["budget", "Infinity", NUMBERS],
    ["travelers", "1.5", NUMBERS],
    ["travelers", "101", NUMBERS],
    ["startDate", "2027-02-30", "Please enter a valid trip start date."],
    ["startDate", "tomorrow", "Please enter a valid trip start date."],
    ["travelStyle", "free", "Please choose a valid travel style."],
    ["destination", "x".repeat(101), "Destination must be 100 characters or fewer."],
    ["interests", "x".repeat(1001), "Interests must be 1000 characters or fewer."],
  ])("rejects %s = %s", (field, value, message) => {
    expect(messageFor({ [field]: value })).toBe(message);
  });

  it.each([null, [], "text", 5])("rejects a body of %j", (body) => {
    expect(parseTripRequest(body)).toEqual({ ok: false, message: REQUIRED });
  });
});

describe("rate limiter", () => {
  it("reports the remaining wait and resets after the window", () => {
    vi.useFakeTimers();
    const check = createRateLimiter({ limit: 2, windowMs: 10_000 });

    expect([check("a"), check("a"), check("a")]).toEqual([0, 0, 10]);
    vi.advanceTimersByTime(4000);
    expect(check("a")).toBe(6);
    expect(check("b")).toBe(0);
    vi.advanceTimersByTime(6000);
    expect(check("a")).toBe(0);
  });

  it("identifies visitors by the first forwarded address", () => {
    const key = (headers: Record<string, string>) =>
      getClientKey(new Request("http://localhost", { headers }));

    expect(key({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" })).toBe(
      "203.0.113.1"
    );
    expect(key({ "x-real-ip": "203.0.113.2" })).toBe("203.0.113.2");
    expect(key({})).toBe("unknown");
  });
});
