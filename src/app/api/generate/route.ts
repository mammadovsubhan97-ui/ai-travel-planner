import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { z } from "zod";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

const Activity = z.object({
  time: z.string(),
  activity: z.string(),
  location: z.string(),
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

const TripPlan = z.object({
  title: z.string(),
  summary: z.string(),
  destination: z.string(),
  departureCity: z.string(),
  startDate: z.string(),
  totalBudget: z.string(),
  travelers: z.string(),
  travelStyle: z.string(),

  days: z.array(TripDay),

  transportationAdvice: z.string(),
  accommodationAdvice: z.string(),

  budgetBreakdown: z.object({
    transportation: z.string(),
    accommodation: z.string(),
    food: z.string(),
    activities: z.string(),
    emergencyReserve: z.string(),
  }),

  travelTips: z.array(z.string()),
});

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
    const {
      destination,
      departureCity,
      startDate,
      days,
      budget,
      travelers,
      travelStyle,
      interests,
    } = await request.json();

    if (
      !destination ||
      !departureCity ||
      !startDate ||
      !days ||
      !budget ||
      !travelers ||
      !travelStyle ||
      !interests
    ) {
      return Response.json(
        {
          success: false,
          message: "Please complete every field.",
        },
        { status: 400 }
      );
    }

    const numberOfDays = Number(days);
    const totalBudget = Number(budget);
    const numberOfTravelers = Number(travelers);

    if (
      !Number.isInteger(numberOfDays) ||
      numberOfDays < 1 ||
      numberOfDays > 10
    ) {
      return Response.json(
        {
          success: false,
          message:
            "Please choose between 1 and 10 days for a detailed itinerary.",
        },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(totalBudget) ||
      totalBudget <= 0 ||
      !Number.isInteger(numberOfTravelers) ||
      numberOfTravelers < 1
    ) {
      return Response.json(
        {
          success: false,
          message:
            "Please enter a valid budget and number of travelers.",
        },
        { status: 400 }
      );
    }

    const [aiResponse, destinationImage] = await Promise.all([
      openai.responses.parse({
        model: "gpt-4o-mini",

        input: [
          {
            role: "system",
            content: `
You are a highly detailed professional travel planner.

Create realistic and geographically efficient itineraries.

Follow these rules:

- Respect the total budget.
- Respect the number of travelers.
- Respect the dates, travel style, and interests.
- Give practical instructions instead of generic advice.
- Organize nearby activities together.
- Include realistic travel time between places.
- Include arrival and departure logistics when appropriate.
- Present prices as estimates.
- Do not invent transit lines, station names, restaurants, prices,
  opening hours, or admission rules.
- When a current detail is uncertain, tell the traveler to verify it.
- Keep the complete trip within the requested budget.
            `.trim(),
          },
          {
            role: "user",
            content: `
Create a highly detailed ${numberOfDays}-day travel itinerary.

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

Create exactly ${numberOfDays} daily plans.

Begin with the supplied start date and use the correct calendar date
for every day.

FOR EVERY MORNING, AFTERNOON, AND EVENING, INCLUDE:

1. Suggested starting time
2. Specific attraction, neighborhood, or activity
3. Location or area
4. Detailed explanation of what to do
5. Recommended duration
6. Step-by-step transportation instructions
7. Transit lines and station names when confidently known
8. Walking time when relevant
9. Estimated admission and transportation cost
10. Booking or reservation advice

FOR EVERY DAY, INCLUDE THREE MEALS:

BREAKFAST:
- Suggested time
- Specific café or restaurant when confidently known
- Neighborhood
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

LUNCH:
- Suggested time
- Specific restaurant when confidently known
- Neighborhood
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

DINNER:
- Suggested time
- Specific restaurant when confidently known
- Neighborhood
- Cuisine
- Recommended food and drink
- Estimated cost for all travelers
- Reservation advice
- Transportation instructions

When you cannot confidently recommend a current restaurant, recommend
a specific neighborhood and restaurant type rather than inventing one.

ALSO INCLUDE FOR EACH DAY:

- Daily transportation summary
- Indoor or bad-weather backup plan
- Realistic total estimated daily cost for all travelers

FOR THE COMPLETE TRIP, INCLUDE:

- Detailed airport-transfer and public transportation advice
- Recommended accommodation neighborhoods
- Complete budget breakdown
- At least six useful travel tips
- Advice about reservations, payments, local customs, safety, and timing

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
          message: "The AI did not return a valid trip plan.",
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