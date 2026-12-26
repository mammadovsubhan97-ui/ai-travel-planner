import { vi } from "vitest";

export const validTripRequest = {
  destination: "Barcelona, Spain",
  departureCity: "New York",
  startDate: "2027-04-12",
  days: "2",
  budget: "3000",
  travelers: "2",
  travelStyle: "budget",
  interests: "Architecture and local food",
};

function activity(name: string) {
  return {
    time: "09:00",
    activity: name,
    location: "Eixample",
    mapQuery: `${name}, Barcelona, Spain`,
    details: "Example details",
    duration: "2 hours",
    transportation: "Walk",
    estimatedCost: "$20",
    bookingAdvice: "Book ahead",
  };
}

function meal(name: string) {
  return {
    time: "13:00",
    restaurant: name,
    neighborhood: "El Born",
    mapQuery: `${name}, Barcelona, Spain`,
    cuisine: "Catalan",
    recommendedOrder: "Tapas",
    estimatedCost: "$40",
    reservationAdvice: "Not needed",
    transportation: "Walk",
  };
}

export function makeTripPlan(numberOfDays: number) {
  return {
    title: "Example Barcelona Trip",
    summary: "An example trip.",
    destination: "Barcelona, Spain",
    departureCity: "New York",
    startDate: "2027-04-12",
    totalBudget: "$3000",
    travelers: "2",
    travelStyle: "budget",
    days: Array.from({ length: numberOfDays }, (_, index) => ({
      day: index + 1,
      date: `2027-04-${12 + index}`,
      title: `Example day ${index + 1}`,
      morning: activity("Morning walk"),
      afternoon: activity("Museum visit"),
      evening: activity("Evening stroll"),
      meals: {
        breakfast: meal("Breakfast cafe"),
        lunch: meal("Lunch bar"),
        dinner: meal("Dinner house"),
      },
      dailyTransportationSummary: "Walking and metro",
      backupPlan: "Visit a museum",
      estimatedCost: "$200",
    })),
    transportationAdvice: "Use the metro.",
    accommodationAdvice: "Stay in Eixample.",
    budgetBreakdown: {
      transportation: "$100",
      accommodation: "$600",
      food: "$500",
      activities: "$200",
      emergencyReserve: "$200",
    },
    travelTips: ["Tip 1", "Tip 2", "Tip 3", "Tip 4", "Tip 5", "Tip 6"],
  };
}

export function openAiResponse(text: string) {
  return Response.json({
    id: "resp_test",
    object: "response",
    created_at: 0,
    status: "completed",
    model: "gpt-4o-mini",
    output: [
      {
        id: "msg_test",
        type: "message",
        role: "assistant",
        status: "completed",
        content: [{ type: "output_text", text, annotations: [] }],
      },
    ],
  });
}

export function unsplashResponse() {
  return Response.json({
    results: [
      {
        urls: { regular: "https://images.unsplash.com/photo-test" },
        alt_description: null,
        user: {
          name: "Test Photographer",
          links: { html: "https://unsplash.com/@test" },
        },
        links: { html: "https://unsplash.com/photos/test" },
      },
    ],
  });
}

type Handler = (init?: RequestInit) => Response | Promise<Response>;

/** Replaces fetch with handlers chosen by hostname. Other hosts throw. */
export function mockHosts(handlers: Record<string, Handler>) {
  const fetchMock = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(input instanceof Request ? input.url : input);
      const handler = handlers[url.hostname];

      if (!handler) {
        throw new Error(`Unmocked network request: ${url.hostname}`);
      }

      return handler(init);
    }
  );

  vi.stubGlobal("fetch", fetchMock);

  return {
    callsTo: (hostname: string) =>
      fetchMock.mock.calls.filter(
        ([input]) =>
          new URL(input instanceof Request ? input.url : input).hostname ===
          hostname
      ),
  };
}

export function jsonRequest(
  path: string,
  body: unknown,
  headers: Record<string, string> = {}
) {
  return new Request(`http://localhost${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": "203.0.113.1",
      ...headers,
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
