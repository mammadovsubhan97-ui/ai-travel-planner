import { z } from "zod";
import { TRAVEL_STYLES, TRIP_LIMITS } from "@/lib/trip-limits";

const REQUIRED_MESSAGE = "Please complete every field.";

const DAYS_MESSAGE =
  "Please choose between 1 and 10 days for a detailed itinerary.";

const NUMBERS_MESSAGE =
  "Please enter a valid budget and number of travelers.";

function requiredText(label: string, maxLength: number) {
  return z
    .string(REQUIRED_MESSAGE)
    .trim()
    .min(1, REQUIRED_MESSAGE)
    .max(maxLength, `${label} must be ${maxLength} characters or fewer.`);
}

// The form sends numbers as strings, so numeric text is accepted too.
function requiredNumber(message: string) {
  return z.preprocess(
    (value) => {
      if (typeof value !== "string") {
        return value;
      }

      return value.trim() === "" ? undefined : Number(value);
    },
    z.number({
      error: (issue) =>
        issue.input === undefined || issue.input === null
          ? REQUIRED_MESSAGE
          : message,
    })
  );
}

const TripRequest = z.object(
  {
    destination: requiredText("Destination", TRIP_LIMITS.placeLength),
    departureCity: requiredText("Departure city", TRIP_LIMITS.placeLength),
    startDate: z
      .string(REQUIRED_MESSAGE)
      .trim()
      .min(1, REQUIRED_MESSAGE)
      .pipe(z.iso.date("Please enter a valid trip start date.")),
    days: requiredNumber(DAYS_MESSAGE).pipe(
      z
        .number()
        .int(DAYS_MESSAGE)
        .min(1, DAYS_MESSAGE)
        .max(TRIP_LIMITS.days, DAYS_MESSAGE)
    ),
    budget: requiredNumber(NUMBERS_MESSAGE).pipe(
      z
        .number()
        .positive(NUMBERS_MESSAGE)
        .max(TRIP_LIMITS.budget, NUMBERS_MESSAGE)
    ),
    travelers: requiredNumber(NUMBERS_MESSAGE).pipe(
      z
        .number()
        .int(NUMBERS_MESSAGE)
        .min(1, NUMBERS_MESSAGE)
        .max(TRIP_LIMITS.travelers, NUMBERS_MESSAGE)
    ),
    travelStyle: z.enum(TRAVEL_STYLES, {
      error: (issue) =>
        issue.input ? "Please choose a valid travel style." : REQUIRED_MESSAGE,
    }),
    interests: requiredText("Interests", TRIP_LIMITS.interestsLength),
  },
  REQUIRED_MESSAGE
);

export type TripRequest = z.infer<typeof TripRequest>;

type TripRequestResult =
  | { ok: true; trip: TripRequest }
  | { ok: false; message: string };

export function parseTripRequest(body: unknown): TripRequestResult {
  const result = TripRequest.safeParse(body);

  if (result.success) {
    return { ok: true, trip: result.data };
  }

  const messages = result.error.issues.map((issue) => issue.message);

  return {
    ok: false,
    message: messages.includes(REQUIRED_MESSAGE)
      ? REQUIRED_MESSAGE
      : messages[0],
  };
}
