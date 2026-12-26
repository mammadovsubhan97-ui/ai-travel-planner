# AI Travel Planner

![Next.js](https://img.shields.io/badge/Next.js-16.5-000000?logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-06B6D4?logo=tailwindcss&logoColor=white)
![OpenAI](https://img.shields.io/badge/OpenAI-gpt--4o--mini-412991)
![Google Maps](https://img.shields.io/badge/Google%20Maps-JavaScript%20API-4285F4?logo=googlemaps&logoColor=white)
![Vitest](https://img.shields.io/badge/Tested%20with-Vitest-6E9F18?logo=vitest&logoColor=white)
![Vercel](https://img.shields.io/badge/Deployed%20on-Vercel-000000?logo=vercel&logoColor=white)

**Project Developer: Subhan Mammadov**  
Computer Science Student | George Mason University

AI Travel Planner is a full-stack web application that turns a short form into a day-by-day travel itinerary, with activities, meals, estimated costs, maps, and a live weather forecast.

## Live demo

### [Open AI Travel Planner](https://ai-travel-planner-subhan.vercel.app)

No account is needed. Generating a trip takes roughly 30 to 40 seconds. Please do not enter personal or sensitive information in the form.

[![AI Travel Planner landing page](docs/screenshots/home.jpg)](https://ai-travel-planner-subhan.vercel.app)

---

## Overview

The traveler enters a destination, departure city, start date, trip length, budget, group size, travel style, and interests. A Next.js route handler sends those details to OpenAI and requires the answer to match a strict Zod schema, so the interface receives structured data instead of free text.

The result page combines that plan with three other services: a destination photo from Unsplash, locations from Google Maps, and a forecast from Open-Meteo.

---

## Key features

| Area | What it does |
|------|--------------|
| **AI itinerary** | Creates a 1 to 10 day plan with morning, afternoon, and evening activities for each day |
| **Meals** | Suggests breakfast, lunch, and dinner each day, with cuisine, what to order, estimated cost, and reservation advice |
| **Personalization** | Uses budget, number of travelers, interests, and one of six travel styles: budget, luxury, adventure, family, romantic, or relaxing |
| **Structured output** | Validates the AI response with Zod and checks that the number of days matches the request |
| **Maps** | Finds each activity and restaurant with Google geocoding, shows it on an embedded map, and links to Google Maps |
| **Weather** | Shows current conditions and a 7-day forecast for the destination |
| **Budget** | Estimates daily costs and breaks the trip down by transportation, accommodation, food, activities, and emergency reserve |
| **Practical advice** | Adds transportation notes, a bad-weather backup plan for each day, areas to stay in, and travel tips |
| **Destination photo** | Displays an Unsplash photo with photographer credit |
| **Interface** | Responsive dark layout with loading, validation, and error messages |
| **API protection** | Checks every request on the server and limits how many trips a visitor can generate |

---

## Screenshots

These images were captured from the live demo using example trip details. They contain no API keys or personal information.

### Trip form

![Trip planning form filled in with an example Barcelona trip](docs/screenshots/plan-form.jpg)

### Generated trip overview

![Generated three-day Barcelona itinerary with a destination photo and trip summary](docs/screenshots/trip-overview.jpg)

### Activity details with an embedded map

![Sagrada Familia activity with duration, cost, directions, and Google Map](docs/screenshots/itinerary-map.jpg)

### Weather forecast

![Current weather and seven-day forecast for Barcelona](docs/screenshots/weather.jpg)

### Budget and travel advice

![Budget breakdown, transportation advice, accommodation advice, and travel tips](docs/screenshots/budget.jpg)

---

## System architecture

```mermaid
graph TB
    subgraph Browser ["Browser: React client"]
        FORM[Trip form]
        RESULT[Itinerary view]
        WEATHER[WeatherForecast]
        MAP[TripMap]
    end

    subgraph Server ["Next.js route handlers"]
        GUARD["Validation and rate limits"]
        GEN["POST /api/generate"]
        WX["POST /api/weather"]
    end

    subgraph External ["External services"]
        OPENAI["OpenAI Responses API"]
        UNSPLASH["Unsplash API"]
        METEO["Open-Meteo API"]
        GOOGLE["Google Maps JavaScript API and Geocoder"]
    end

    FORM -->|trip details| GUARD
    GUARD -->|accepted requests| GEN
    GEN -->|prompt and Zod schema| OPENAI
    GEN -->|photo search| UNSPLASH
    GEN -->|validated plan and photo| RESULT
    RESULT --> WEATHER
    RESULT --> MAP
    WEATHER -->|geocode destination| GOOGLE
    WEATHER -->|coordinates| GUARD
    GUARD -->|accepted requests| WX
    WX -->|forecast request| METEO
    MAP -->|geocode places and load maps| GOOGLE
```

1. The form posts the trip details to `/api/generate`, which checks their type, size, and values and applies the rate limits. Refused requests never reach OpenAI.
2. The server requests the itinerary and the destination photo in parallel. If the photo request fails, the trip is still returned without it.
3. The server confirms that the plan has the requested number of days, then returns it to the browser.
4. The browser geocodes the destination with Google Maps and sends the coordinates to `/api/weather`, which calls Open-Meteo.
5. Each activity and meal is geocoded in the browser. Its map is displayed when the traveler selects **Show on Map**.

### Project structure

```text
src/
├── app/
│   ├── page.tsx                  Landing page
│   ├── layout.tsx                Root layout, fonts, and site metadata
│   ├── plan/
│   │   ├── page.tsx              Trip form and itinerary view
│   │   ├── TripMap.tsx           Geocoding and embedded Google Map
│   │   └── WeatherForecast.tsx   Current weather and 7-day forecast
│   └── api/
│       ├── generate/route.ts     OpenAI itinerary and Unsplash photo
│       └── weather/route.ts      Open-Meteo forecast
└── lib/
    ├── api-guard.ts              Request size and type checks, rate limiter
    ├── trip-limits.ts            Limits shared by the form and the API
    └── trip-request.ts           Trip request validation
tests/                            Automated tests with mocked services
docs/                             Screenshots and API key setup guide
```

---

## Technology stack

- **Framework:** Next.js 16.5 (App Router, Turbopack), React 19.2 with React Compiler
- **Language:** TypeScript 5
- **Styling:** Tailwind CSS 4
- **AI:** OpenAI Responses API with `gpt-4o-mini` and structured outputs
- **Validation:** Zod 4
- **Maps:** Google Maps JavaScript API through `@react-google-maps/api`
- **Weather:** Open-Meteo, which this app uses without an API key
- **Photos:** Unsplash API
- **Testing:** Vitest and React Testing Library
- **Hosting:** Vercel

---

## Local installation

### Requirements

- Node.js 20.19 or later, and npm
- An [OpenAI API key](https://platform.openai.com/api-keys) with available credit
- A [Google Maps API key](https://developers.google.com/maps/documentation/javascript/get-api-key) with the **Maps JavaScript API** and **Geocoding API** enabled
- Optional: an [Unsplash access key](https://unsplash.com/developers) for destination photos

OpenAI and Google Maps usage may be billed to your own accounts.

### 1. Clone and install

```bash
git clone https://github.com/mammadovsubhan97-ui/ai-travel-planner.git
cd ai-travel-planner
npm ci
```

### 2. Configure environment variables

Create a file named `.env.local` in the project root:

```bash
OPENAI_API_KEY=your_openai_api_key
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_api_key
UNSPLASH_ACCESS_KEY=your_unsplash_access_key
```

| Variable | Required | Used by | Visible in the browser |
|----------|----------|---------|------------------------|
| `OPENAI_API_KEY` | Yes | `/api/generate` | No |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | For maps and weather | Browser components | **Yes** |
| `UNSPLASH_ACCESS_KEY` | No | `/api/generate` | No |

Weather depends on the Google Maps key because the destination is converted to coordinates with Google geocoding.

### 3. Run the app

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### Other commands

| Command | Purpose |
|---------|---------|
| `npm run build` | Create a production build. `OPENAI_API_KEY` must be set, or the build stops |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm test` | Run the automated tests |

---

## Testing

```bash
npm test
```

The tests cover:

- **Itinerary generation:** the request sent to OpenAI, valid plans, wrong day counts, incomplete or malformed answers, and provider errors
- **Input validation:** required fields, limits, dates, malformed JSON, and oversized requests
- **Rate limiting:** limits for each visitor and for all visitors, and recovery after the waiting period
- **Weather:** forecast data, invalid coordinates, and provider failures
- **Interface:** the trip form, error messages, weather panel, and map component

All external services are mocked, and any unmocked network request fails the test. No API keys are needed and no paid requests are made. The tests do not judge the quality of real AI answers.

---

## Security and privacy

### API keys

- `.env*` files are ignored by Git. Never commit real keys.
- The OpenAI and Unsplash keys are read only in server code.
- The Google Maps key is included in the browser bundle, as the Maps JavaScript API requires. Restrict your key to your website addresses and to the two APIs listed above.
- Follow the [API key setup guide](docs/api-key-setup.md) to restrict the Google key, add a Vercel Firewall limit, and control OpenAI spending.
- If a key is ever exposed, revoke it and create a new one. Deleting it from the code is not enough.

### API protection

- Trip requests are limited to 5 per visitor every 10 minutes, and 60 per hour in total. Weather requests are limited to 30 per visitor every minute.
- Requests must be JSON, within a size limit, and pass server-side validation before any external service is called.
- Provider error details are logged on the server and are not shown to visitors.
- Visitors are identified by IP address, which is held in server memory only for rate limiting.

### Data handling

- The app has no accounts, database, or analytics code. Trip plans are held in page memory and disappear when the page is refreshed.
- Trip details are sent to **OpenAI** to generate the itinerary.
- The destination is sent to **Unsplash** to find a photo, which the browser then loads from Unsplash.
- The destination and suggested places are sent to **Google Maps** for geocoding and maps.
- Destination coordinates are sent to **Open-Meteo** for the forecast.
- Each provider, and the hosting platform, handles requests under its own privacy and retention policies.

---

## Known limitations

- **AI output can be wrong.** Restaurants, prices, opening hours, and routes are not checked against live data and may be outdated or inaccurate. An activity may also be placed in the wrong part of the day. Verify details before booking.
- **Budgets are estimates.** The app does not search real flight or hotel prices, and it does not verify that the totals add up or stay within the budget.
- **Weather is for the next 7 days,** not for the travel dates.
- **Maps can be approximate.** If Google cannot match a suggested place exactly, the map may show only the general area.
- **Every place is geocoded when a plan loads,** even if its map stays closed, so longer trips use more Google Maps quota.
- **Trips cannot be saved,** shared, exported, or edited.
- **Trips are limited to 10 days,** and the interface is in English with US dollars and Fahrenheit only.
- **Rate limits are kept in memory,** so each server instance counts separately and counts reset on restart. Add a limit at the hosting provider as well. People who share a network also share a limit.
- **There is no user authentication.** Anyone can use the public demo within its limits.

---

## Development roadmap

These are ideas for future work. None of them is implemented yet.

**Reliability and security**

- [ ] Rate limits shared across server instances
- [ ] Continuous integration for tests and linting
- [ ] End-to-end browser tests
- [ ] Geocoding only when a map is opened

**Trip planning**

- [ ] Weather matched to the travel dates when a forecast is available
- [ ] Budget totals checked by the application
- [ ] Editing or regenerating a single day
- [ ] Place details verified against a live data source

**User experience**

- [ ] Saved and shareable trips
- [ ] PDF or calendar export
- [ ] Currency and temperature unit options
- [ ] Progress updates while a trip is generated

---

## Acknowledgments

- [OpenAI](https://platform.openai.com/docs) for itinerary generation
- [Google Maps Platform](https://developers.google.com/maps) for maps and geocoding
- [Open-Meteo](https://open-meteo.com/) for weather data
- [Unsplash](https://unsplash.com/) and its photographers for destination photos. The photo in the example trip is by Logan Armstrong

---

## Author

**Subhan Mammadov**  
Computer Science, George Mason University  
GitHub: [@mammadovsubhan97-ui](https://github.com/mammadovsubhan97-ui)
