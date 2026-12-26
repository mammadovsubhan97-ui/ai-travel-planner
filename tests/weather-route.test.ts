import { beforeEach, describe, expect, it, vi } from "vitest";
import { jsonRequest, mockHosts } from "./helpers";

const OPEN_METEO = "api.open-meteo.com";
const barcelona = { latitude: 41.39, longitude: 2.17 };

const forecast = {
  current: { temperature_2m: 64.2, weather_code: 2 },
  daily: {
    time: ["2026-12-26", "2026-12-27"],
    weather_code: [45, 3],
    temperature_2m_max: [64, 57],
    temperature_2m_min: [53, 48],
  },
};

async function loadRoute() {
  vi.resetModules();
  return (await import("@/app/api/weather/route")).POST;
}

const weatherRequest = (body: unknown) => jsonRequest("/api/weather", body);

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("weather forecast", () => {
  it("requests a 7-day Fahrenheit forecast and reshapes the result", async () => {
    const network = mockHosts({ [OPEN_METEO]: () => Response.json(forecast) });
    const POST = await loadRoute();

    const response = await POST(weatherRequest(barcelona));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      current: { temperature_2m: 64.2, weathercode: 2 },
      daily: {
        time: ["2026-12-26", "2026-12-27"],
        weathercode: [45, 3],
        temperature_2m_max: [64, 57],
        temperature_2m_min: [53, 48],
      },
    });

    const query = new URL(String(network.callsTo(OPEN_METEO)[0][0]))
      .searchParams;
    expect(query.get("latitude")).toBe("41.39");
    expect(query.get("longitude")).toBe("2.17");
    expect(query.get("forecast_days")).toBe("7");
    expect(query.get("temperature_unit")).toBe("fahrenheit");
  });

  it("accepts coordinates of zero", async () => {
    mockHosts({ [OPEN_METEO]: () => Response.json(forecast) });
    const POST = await loadRoute();

    const response = await POST(weatherRequest({ latitude: 0, longitude: 0 }));

    expect(response.status).toBe(200);
  });

  it.each([
    ["missing", {}],
    ["null", { latitude: null, longitude: null }],
    ["text", { latitude: "north", longitude: "east" }],
    ["out of range", { latitude: 91, longitude: 181 }],
    ["not an object", [41.39, 2.17]],
  ])("rejects coordinates that are %s", async (_case, body) => {
    const network = mockHosts({ [OPEN_METEO]: () => Response.json(forecast) });
    const POST = await loadRoute();

    const response = await POST(weatherRequest(body));

    expect(response.status).toBe(400);
    expect(network.callsTo(OPEN_METEO)).toHaveLength(0);
  });
});

describe("weather errors", () => {
  it("returns 502 when the provider fails", async () => {
    mockHosts({
      [OPEN_METEO]: () => new Response("upstream detail", { status: 503 }),
    });
    const POST = await loadRoute();

    const response = await POST(weatherRequest(barcelona));
    const text = await response.text();

    expect(response.status).toBe(502);
    expect(text).not.toContain("upstream detail");
  });

  it("returns 502 when the forecast is incomplete", async () => {
    mockHosts({
      [OPEN_METEO]: () => Response.json({ current: forecast.current }),
    });
    const POST = await loadRoute();

    expect((await POST(weatherRequest(barcelona))).status).toBe(502);
  });

  it("returns 500 when the provider cannot be reached", async () => {
    mockHosts({
      [OPEN_METEO]: () => {
        throw new TypeError("fetch failed");
      },
    });
    const POST = await loadRoute();

    const response = await POST(weatherRequest(barcelona));

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Unable to load weather." });
  });

  it("limits each visitor to 30 requests per minute", async () => {
    const network = mockHosts({ [OPEN_METEO]: () => Response.json(forecast) });
    const POST = await loadRoute();

    for (let count = 0; count < 30; count += 1) {
      expect((await POST(weatherRequest(barcelona))).status).toBe(200);
    }

    const blocked = await POST(weatherRequest(barcelona));

    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("Retry-After"))).toBeGreaterThan(0);
    expect(network.callsTo(OPEN_METEO)).toHaveLength(30);
  });
});
