import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";
import {
  createRateLimiter,
  getClientKey,
  readJsonBody,
} from "@/lib/api-guard";
import { parseTripRequest } from "@/lib/trip-request";

const MAX_BODY_BYTES = 10_000;

// Every accepted request is a paid OpenAI call, so both limits are strict.
const checkClientLimit = createRateLimiter({
  limit: 5,
  windowMs: 10 * 60 * 1000,
});

const checkOverallLimit = createRateLimiter({
  limit: 60,
  windowMs: 60 * 60 * 1000,
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const Activity = z.object({
  time: z.string(),
  activity: z.string(),
  location: z.string(),

  // Used by Google Maps to find the correct place.
  mapQuery: z.string(),

  details: z.string(),
  duration: z.string(),
  transportation: z.string(),
  estimatedCost: z.string(),
  bookingAdvice: z.string(),
});

const Meal = z.object({
  time: z.string(),
  restaurant: z.string(),
  neighborhood: z.string(),

  // Used by Google Maps to find the restaurant.
  mapQuery: z.string(),

  cuisine: z.string(),
  recommendedOrder: z.string(),
  estimatedCost: z.string(),
  reservationAdvice: z.string(),
  transportation: z.string(),
});

const TripDay = z.object({
  day: z.number(),
  date: z.string(),
  title: z.string(),

  morning: Activity,
  afternoon: Activity,
  evening: Activity,

  meals: z.object({
    breakfast: Meal,
    lunch: Meal,
    dinner: Meal,
  }),

  dailyTransportationSummary: z.string(),
  backupPlan: z.string(),
  estimatedCost: z.string(),
});

function createTripPlanSchema(numberOfDays: number) {
  return z.object({
    title: z.string(),
    summary: z.string(),
    destination: z.string(),
    departureCity: z.string(),
    startDate: z.string(),
    totalBudget: z.string(),
    travelers: z.string(),
    travelStyle: z.string(),

    days: z.array(TripDay).length(numberOfDays),

    transportationAdvice: z.string(),
    accommodationAdvice: z.string(),

    budgetBreakdown: z.object({
      transportation: z.string(),
      accommodation: z.string(),
      food: z.string(),
      activities: z.string(),
      emergencyReserve: z.string(),
    }),

    travelTips: z.array(z.string()).min(6),
  });
}

type UnsplashPhoto = {
  urls: {
    regular: string;
  };

  alt_description: string | null;

  user: {
    name: string;

    links: {
      html: string;
    };
  };

  links: {
    html: string;
  };
};

type UnsplashSearchResponse = {
  results: UnsplashPhoto[];
};

async function getDestinationImage(destination: string) {
  const accessKey = process.env.UNSPLASH_ACCESS_KEY;

  if (!accessKey) {
    console.error("UNSPLASH_ACCESS_KEY is missing.");
    return null;
  }

  try {
    const query = encodeURIComponent(
      `${destination} travel landmark city`
    );

    const imageResponse = await fetch(
      `https://api.unsplash.com/search/photos?query=${query}&orientation=landscape&per_page=1`,
      {
        headers: {
          Authorization: `Client-ID ${accessKey}`,
        },
        cache: "no-store",
      }
    );

    if (!imageResponse.ok) {
      console.error(
        "Unsplash request failed:",
        imageResponse.status,
        await imageResponse.text()
      );

      return null;
    }

    const imageData =
      (await imageResponse.json()) as UnsplashSearchResponse;

    const photo = imageData.results[0];

    if (!photo) {
      return null;
    }

    return {
      imageUrl: photo.urls.regular,

      altText:
        photo.alt_description ||
        `Travel photograph of ${destination}`,

      photographerName: photo.user.name,

      photographerUrl:
        `${photo.user.links.html}` +
        "?utm_source=ai_travel_planner&utm_medium=referral",

      unsplashUrl:
        `${photo.links.html}` +
        "?utm_source=ai_travel_planner&utm_medium=referral",
    };
  } catch (error) {
    console.error("Unsplash image error:", error);
    return null;
  }
}

export async function POST(request: Request) {
  try {
    const body = await readJsonBody(request, MAX_BODY_BYTES);

    if (!body.ok) {
      return Response.json(
        { success: false, message: body.message },
        { status: body.status }
      );
    }

    const parsedRequest = parseTripRequest(body.data);

    if (!parsedRequest.ok) {
      return Response.json(
        { success: false, message: parsedRequest.message },
        { status: 400 }
      );
    }

    const retryAfter =
      checkClientLimit(getClientKey(request)) || checkOverallLimit("all");

    if (retryAfter > 0) {
      return Response.json(
        {
          success: false,
          message:
            "Too many trips have been requested. Please try again later.",
        },
        {
          status: 429,
          headers: { "Retry-After": String(retryAfter) },
        }
      );
    }

    const {
      destination,
      departureCity,
      startDate,
      days: numberOfDays,
      budget: totalBudget,
      travelers: numberOfTravelers,
      travelStyle,
      interests,
    } = parsedRequest.trip;

    const TripPlan = createTripPlanSchema(numberOfDays);

    const [aiResponse, destinationImage] = await Promise.all([
      openai.responses.parse({
        model: "gpt-4o-mini",
        max_output_tokens: 16000,

        input: [
          {
            role: "system",

            content: `
You are a highly detailed professional travel planner.

Create realistic, geographically efficient itineraries.

Follow these rules:

- Respect the total budget.
- Respect the number of travelers.
- Respect the dates, travel style, and interests.
- Give practical instructions instead of generic advice.
- Organize nearby activities together.
- Include realistic travel time between places.
- Include arrival and departure logistics when appropriate.
- Present all prices as estimates.
- Do not invent transit lines, station names, restaurants,
  addresses, prices, opening hours, or admission rules.
- When a current detail is uncertain, tell the traveler to verify it.
- Keep the complete trip within the requested budget.
- Return exactly the requested number of days.

GOOGLE MAPS LOCATION RULES:

- Every morning, afternoon, evening, breakfast, lunch, and dinner
  must include a mapQuery.
- mapQuery must be a concise Google Maps searchable phrase.
- Include the place name, city, and country.
- Include the neighborhood when it improves accuracy.
- Do not invent street numbers or exact addresses.
- Use official or commonly recognized place names when known.
- If recommending a general area instead of a specific business,
  make the mapQuery the neighborhood or landmark area.
            `.trim(),
          },

          {
            role: "user",

            content: `
Create a highly detailed ${numberOfDays}-day travel itinerary.

IMPORTANT:
Create exactly ${numberOfDays} separate daily plans.

The days array must contain exactly ${numberOfDays} items:

${Array.from(
  { length: numberOfDays },
  (_, index) => `- Day ${index + 1}`
).join("\n")}

Do not stop after Day 1.
Do not combine multiple days into one item.
Complete every requested day before finishing.

TRIP INFORMATION

Destination:
${destination}

Departure city:
${departureCity}

Trip start date:
${startDate}

Number of travelers:
${numberOfTravelers}

Total trip budget:
$${totalBudget}

Travel style:
${travelStyle}

Interests and preferences:
${interests}

DATE REQUIREMENT

Begin on ${startDate}.

Create one consecutive calendar date for every day:

- Day 1 uses the trip start date.
- Day 2 uses the following date.
- Continue through Day ${numberOfDays}.

FOR EVERY MORNING, AFTERNOON, AND EVENING, INCLUDE:

1. Suggested starting time
2. Specific attraction, neighborhood, or activity
3. Location or area
4. A Google Maps mapQuery
5. Detailed explanation of what to do
6. Recommended duration
7. Step-by-step transportation instructions
8. Transit lines and station names when confidently known
9. Walking time when relevant
10. Estimated admission and transportation cost
11. Booking or reservation advice

MAP QUERY EXAMPLES

Good:
- "Museu Picasso de Barcelona, Barcelona, Spain"
- "Barceloneta Beach, Barcelona, Spain"
- "Sagrada Família, Barcelona, Spain"
- "Gothic Quarter, Barcelona, Spain"

Bad:
- "Museum"
- "Beach"
- "Downtown"
- An invented street address

FOR EVERY DAY, INCLUDE THREE MEALS:

BREAKFAST:
- Suggested time
- Specific café or restaurant when confidently known
- Neighborhood
- Google Maps mapQuery
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

LUNCH:
- Suggested time
- Specific restaurant when confidently known
- Neighborhood
- Google Maps mapQuery
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

DINNER:
- Suggested time
- Specific restaurant when confidently known
- Neighborhood
- Google Maps mapQuery
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

When you cannot confidently recommend a current restaurant:

- Recommend a specific neighborhood and restaurant type.
- Use the neighborhood as the mapQuery.
- Do not invent a restaurant.

Example:

restaurant:
"Traditional tapas restaurant in El Born"

neighborhood:
"El Born"

mapQuery:
"El Born, Barcelona, Spain"

ALSO INCLUDE FOR EVERY DAY:

- Daily transportation summary
- Indoor or bad-weather backup plan
- Realistic total estimated daily cost for all travelers

FOR THE COMPLETE TRIP, INCLUDE:

- Detailed airport-transfer and public transportation advice
- Recommended accommodation neighborhoods
- Complete budget breakdown
- At least six useful travel tips
- Reservation advice
- Payment advice
- Local customs
- Safety information
- Timing advice

FINAL CHECK BEFORE RESPONDING:

- The days array contains exactly ${numberOfDays} items.
- Day 1 through Day ${numberOfDays} are included.
- Every day contains morning, afternoon, and evening.
- Every day contains breakfast, lunch, and dinner.
- Every activity and meal contains a useful mapQuery.
- Every mapQuery includes the destination city or area.
- No mapQuery contains an invented address.
- Do not return an incomplete itinerary.

Make the itinerary detailed, specific, and practical.
Do not make the response brief or generic.
            `.trim(),
          },
        ],

        text: {
          format: zodTextFormat(
            TripPlan,
            "detailed_trip_plan"
          ),
        },
      }),

      getDestinationImage(destination),
    ]);

    const tripPlan = aiResponse.output_parsed;

    if (!tripPlan) {
      return Response.json(
        {
          success: false,
          message:
            "The AI did not return a valid complete trip plan.",
        },
        { status: 500 }
      );
    }

    if (tripPlan.days.length !== numberOfDays) {
      console.error(
        `Wrong number of days. Requested: ${numberOfDays}. Returned: ${tripPlan.days.length}.`
      );

      return Response.json(
        {
          success: false,
          message:
            `The AI returned ${tripPlan.days.length} day(s), ` +
            `but you requested ${numberOfDays}. Please try again.`,
        },
        { status: 500 }
      );
    }

    return Response.json({
      success: true,
      tripPlan,
      destinationImage,
    });
  } catch (error) {
    console.error("Generate route error:", error);

    return Response.json(
      {
        success: false,
        message:
          "The detailed trip could not be generated. Please try again.",
      },
      { status: 500 }
    );
  }
}