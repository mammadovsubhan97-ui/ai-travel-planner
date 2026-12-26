// @vitest-environment happy-dom
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PlanPage from "@/app/plan/page";
import TripMap from "@/app/plan/TripMap";
import WeatherForecast from "@/app/plan/WeatherForecast";
import { makeTripPlan, validTripRequest } from "./helpers";

vi.mock("@react-google-maps/api", () => ({
  useJsApiLoader: () => ({ isLoaded: true, loadError: undefined }),
  GoogleMap: () => <div data-testid="google-map" />,
}));

type GeocodeCallback = (results: unknown[] | null, status: string) => void;

const geocode =
  vi.fn<(request: { address: string }, callback: GeocodeCallback) => void>();

const place = (address: string) => [
  {
    formatted_address: address,
    geometry: { location: { lat: () => 41.39, lng: () => 2.17 } },
  },
];

beforeEach(() => {
  geocode.mockReset();
  geocode.mockImplementation(({ address }, callback) =>
    callback(place(`${address} (matched)`), "OK")
  );

  vi.stubGlobal("google", {
    maps: {
      Geocoder: class {
        geocode = geocode;
      },
      GeocoderStatus: { OK: "OK" },
    },
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(cleanup);

describe("TripMap", () => {
  it("shows the matched address and opens the map on request", () => {
    render(<TripMap title="Museum" mapQuery="Picasso Museum" />);

    expect(screen.getByText("Picasso Museum (matched)")).toBeTruthy();
    expect(screen.queryByTestId("google-map")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show on Map" }));

    expect(screen.getByTestId("google-map")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Hide Map" })).toBeTruthy();
  });

  it("explains when a place cannot be found", () => {
    geocode.mockImplementation((_request, callback) =>
      callback([], "ZERO_RESULTS")
    );
    render(<TripMap title="Nowhere" mapQuery="Nowhere" defaultOpen />);

    expect(
      screen.getByText("Google Maps could not find this location.")
    ).toBeTruthy();
    expect(screen.queryByTestId("google-map")).toBeNull();
  });

  it("ignores a late result from an earlier search", () => {
    const callbacks: Record<string, GeocodeCallback> = {};
    geocode.mockImplementation(({ address }, callback) => {
      callbacks[address] = callback;
    });

    const { rerender } = render(
      <TripMap title="Place" mapQuery="First" defaultOpen />
    );
    expect(screen.getByText("Finding Place...")).toBeTruthy();

    rerender(<TripMap title="Place" mapQuery="Second" defaultOpen />);
    act(() => callbacks.Second(place("Second address"), "OK"));
    act(() => callbacks.First(place("First address"), "OK"));

    expect(screen.getByText("Second address")).toBeTruthy();
    expect(screen.queryByText("First address")).toBeNull();
  });
});

describe("WeatherForecast", () => {
  it("shows current conditions and each forecast day", async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({
        current: { temperature_2m: 64.4, weathercode: 0 },
        daily: {
          time: ["2026-12-26", "2026-12-27"],
          weathercode: [61, 95],
          temperature_2m_max: [60.6, 57],
          temperature_2m_min: [50, 48],
        },
      })
    );
    vi.stubGlobal("fetch", fetchMock);

    render(<WeatherForecast destination="Barcelona" />);

    expect(await screen.findByText("Clear sky")).toBeTruthy();
    expect(screen.getByText("64°F")).toBeTruthy();
    expect(screen.getByText("Sat, Dec 26")).toBeTruthy();
    expect(screen.getByText("Rain")).toBeTruthy();
    expect(screen.getByText("61°F")).toBeTruthy();
    expect(screen.getByText("Thunderstorm")).toBeTruthy();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/weather",
      expect.objectContaining({
        body: JSON.stringify({ latitude: 41.39, longitude: 2.17 }),
      })
    );
  });

  it("shows the API's error message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "Too many weather requests." }, { status: 429 })
      )
    );

    render(<WeatherForecast destination="Barcelona" />);

    expect(await screen.findByText("Too many weather requests.")).toBeTruthy();
  });

  it("explains when the destination cannot be found", async () => {
    geocode.mockImplementation((_request, callback) =>
      callback(null, "ZERO_RESULTS")
    );

    render(<WeatherForecast destination="Nowhere" />);

    expect(
      await screen.findByText(/destination could not be found/)
    ).toBeTruthy();
  });
});

describe("trip form", () => {
  function submitTrip() {
    const { container } = render(<PlanPage />);
    const type = (selector: string, value: string) =>
      fireEvent.change(container.querySelector(selector)!, {
        target: { value },
      });

    type("input[placeholder='Paris']", validTripRequest.destination);
    type("input[placeholder='New York']", validTripRequest.departureCity);
    type("input[type='date']", validTripRequest.startDate);
    type("input[placeholder='5']", validTripRequest.days);
    type("input[placeholder='3000']", validTripRequest.budget);
    type("input[placeholder='2']", validTripRequest.travelers);
    type("textarea", validTripRequest.interests);
    fireEvent.submit(container.querySelector("form")!);
  }

  function mockApi(generate: () => Response) {
    const fetchMock = vi.fn<
      (url: string, init?: RequestInit) => Promise<Response>
    >(async (url) =>
      url === "/api/generate"
        ? generate()
        : Response.json({ error: "Weather is not part of this test." })
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("submits the form and shows the full itinerary", async () => {
    const fetchMock = mockApi(() =>
      Response.json({
        success: true,
        tripPlan: makeTripPlan(2),
        destinationImage: {
          imageUrl: "https://images.unsplash.com/photo-test?w=1080",
          altText: "Barcelona skyline",
          photographerName: "Test Photographer",
          photographerUrl: "https://unsplash.com/@test",
          unsplashUrl: "https://unsplash.com/photos/test",
        },
      })
    );

    submitTrip();

    expect(await screen.findByText("Example Barcelona Trip")).toBeTruthy();
    expect(screen.getByText("Example day 1")).toBeTruthy();
    expect(screen.getByText("Example day 2")).toBeTruthy();
    expect(screen.getByText("$600")).toBeTruthy();
    expect(screen.getByText("Tip 6")).toBeTruthy();
    expect(screen.getByAltText("Barcelona skyline").getAttribute("src")).toBe(
      "https://images.unsplash.com/photo-test?w=1080"
    );
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]?.body))).toEqual(
      validTripRequest
    );
  });

  it("shows the server's message when a request is refused", async () => {
    mockApi(() =>
      Response.json(
        { success: false, message: "Too many trips have been requested." },
        { status: 429 }
      )
    );

    submitTrip();

    expect(
      await screen.findByText("Too many trips have been requested.")
    ).toBeTruthy();
    expect(screen.queryByText("Example Barcelona Trip")).toBeNull();
  });
});
