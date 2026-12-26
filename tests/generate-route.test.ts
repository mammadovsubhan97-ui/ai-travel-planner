import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  jsonRequest,
  makeTripPlan,
  mockHosts,
  openAiResponse,
  unsplashResponse,
  validTripRequest,
} from "./helpers";

const OPENAI = "api.openai.com";
const UNSPLASH = "api.unsplash.com";

// A fresh module gives each test its own OpenAI client and rate limit counts.
async function loadRoute() {
  vi.resetModules();
  return (await import("@/app/api/generate/route")).POST;
}

function tripRequest(
  overrides: Record<string, unknown> = {},
  headers: Record<string, string> = {}
) {
  return jsonRequest(
    "/api/generate",
    { ...validTripRequest, ...overrides },
    headers
  );
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("itinerary generation", () => {
  it("returns the validated plan and destination photo", async () => {
    const network = mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    const response = await POST(tripRequest());
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.success).toBe(true);
    expect(result.tripPlan).toEqual(makeTripPlan(2));
    expect(result.destinationImage).toMatchObject({
      imageUrl: "https://images.unsplash.com/photo-test",
      altText: "Travel photograph of Barcelona, Spain",
      photographerName: "Test Photographer",
    });
    expect(network.callsTo(OPENAI)).toHaveLength(1);
  });

  it("sends the trip details and a strict schema for the exact day count", async () => {
    const network = mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    await POST(tripRequest());

    const [, init] = network.callsTo(OPENAI)[0];
    const sent = JSON.parse(String(init?.body));

    expect(sent.model).toBe("gpt-4o-mini");
    expect(sent.max_output_tokens).toBe(16000);
    expect(sent.input[1].content).toContain("2-day travel itinerary");
    expect(sent.input[1].content).toContain("Barcelona, Spain");
    expect(sent.input[1].content).toContain("$3000");
    expect(sent.text.format).toMatchObject({
      type: "json_schema",
      name: "detailed_trip_plan",
      strict: true,
    });
    expect(sent.text.format.schema.properties.days).toMatchObject({
      minItems: 2,
      maxItems: 2,
    });
  });

  it("still returns the plan when the photo service fails", async () => {
    mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: () => new Response("Rate Limit Exceeded", { status: 403 }),
    });
    const POST = await loadRoute();

    const response = await POST(tripRequest());
    const result = await response.json();

    expect(response.status).toBe(200);
    expect(result.tripPlan.days).toHaveLength(2);
    expect(result.destinationImage).toBeNull();
  });
});

describe("itinerary generation errors", () => {
  it.each([
    ["the wrong number of days", JSON.stringify(makeTripPlan(1))],
    ["a plan with missing fields", JSON.stringify({ title: "Incomplete" })],
    ["text that is not JSON", "Here is your trip!"],
  ])("returns 500 when the AI returns %s", async (_case, text) => {
    mockHosts({
      [OPENAI]: () => openAiResponse(text),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    const response = await POST(tripRequest());
    const result = await response.json();

    expect(response.status).toBe(500);
    expect(result.success).toBe(false);
    expect(result.tripPlan).toBeUndefined();
  });

  it("hides provider error details from the visitor", async () => {
    mockHosts({
      [OPENAI]: () =>
        Response.json(
          { error: { message: "Incorrect API key provided: secret-value" } },
          { status: 401 }
        ),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    const response = await POST(tripRequest());
    const text = await response.text();

    expect(response.status).toBe(500);
    expect(text).toContain("could not be generated");
    expect(text).not.toContain("secret-value");
  });
});

describe("request protection", () => {
  it("rejects invalid requests without calling OpenAI or Unsplash", async () => {
    const network = mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    const responses = await Promise.all([
      POST(tripRequest({ days: "11" })),
      POST(tripRequest({ destination: "" })),
      POST(tripRequest({ interests: "x".repeat(1001) })),
      POST(jsonRequest("/api/generate", "{not json")),
      POST(tripRequest({}, { "Content-Type": "text/plain" })),
      POST(tripRequest({ interests: "x".repeat(20_000) })),
    ]);

    expect(responses.map((response) => response.status)).toEqual([
      400, 400, 400, 400, 415, 413,
    ]);
    expect(network.callsTo(OPENAI)).toHaveLength(0);
    expect(network.callsTo(UNSPLASH)).toHaveLength(0);
  });

  it("limits each visitor to 5 trips per 10 minutes", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const network = mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    for (let count = 0; count < 5; count += 1) {
      expect((await POST(tripRequest())).status).toBe(200);
    }

    const blocked = await POST(tripRequest());

    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("Retry-After")).toBe("600");
    expect((await blocked.json()).message).toContain("Too many trips");
    expect(network.callsTo(OPENAI)).toHaveLength(5);

    const otherVisitor = tripRequest({}, { "x-forwarded-for": "203.0.113.2" });
    expect((await POST(otherVisitor)).status).toBe(200);

    vi.setSystemTime(Date.now() + 10 * 60 * 1000);
    expect((await POST(tripRequest())).status).toBe(200);
  });

  it("does not count invalid requests against the visitor", async () => {
    mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();

    for (let count = 0; count < 10; count += 1) {
      await POST(tripRequest({ days: "0" }));
    }

    expect((await POST(tripRequest())).status).toBe(200);
  });

  it("caps trips from all visitors at 60 per hour", async () => {
    const network = mockHosts({
      [OPENAI]: () => openAiResponse(JSON.stringify(makeTripPlan(2))),
      [UNSPLASH]: unsplashResponse,
    });
    const POST = await loadRoute();
    const statuses: number[] = [];

    for (let visitor = 0; visitor < 61; visitor += 1) {
      const response = await POST(
        tripRequest({}, { "x-forwarded-for": `198.51.100.${visitor}` })
      );
      statuses.push(response.status);
    }

    expect(statuses.slice(0, 60).every((status) => status === 200)).toBe(true);
    expect(statuses[60]).toBe(429);
    expect(network.callsTo(OPENAI)).toHaveLength(60);
  });
});
