// Shared with the browser form, so keep this file free of server-only imports.
export const TRAVEL_STYLES = [
  "budget",
  "luxury",
  "adventure",
  "family",
  "romantic",
  "relaxing",
] as const;

export const TRIP_LIMITS = {
  placeLength: 100,
  interestsLength: 1000,
  days: 10,
  budget: 10_000_000,
  travelers: 100,
} as const;
