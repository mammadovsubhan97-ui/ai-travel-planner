"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { TRIP_LIMITS } from "@/lib/trip-limits";
import TripMap from "./TripMap";
import WeatherForecast from "./WeatherForecast";

type Activity = {
  time: string;
  activity: string;
  location: string;
  mapQuery: string;
  details: string;
  duration: string;
  transportation: string;
  estimatedCost: string;
  bookingAdvice: string;
};

type Meal = {
  time: string;
  restaurant: string;
  neighborhood: string;
  mapQuery: string;
  cuisine: string;
  recommendedOrder: string;
  estimatedCost: string;
  reservationAdvice: string;
  transportation: string;
};

type TripDay = {
  day: number;
  date: string;
  title: string;
  morning: Activity;
  afternoon: Activity;
  evening: Activity;
  meals: {
    breakfast: Meal;
    lunch: Meal;
    dinner: Meal;
  };
  dailyTransportationSummary: string;
  backupPlan: string;
  estimatedCost: string;
};

type BudgetBreakdown = {
  transportation: string;
  accommodation: string;
  food: string;
  activities: string;
  emergencyReserve: string;
};

type TripPlan = {
  title: string;
  summary: string;
  destination: string;
  departureCity: string;
  startDate: string;
  totalBudget: string;
  travelers: string;
  travelStyle: string;
  days: TripDay[];
  transportationAdvice: string;
  accommodationAdvice: string;
  budgetBreakdown: BudgetBreakdown;
  travelTips: string[];
};

type DestinationImage = {
  imageUrl: string;
  altText: string;
  photographerName: string;
  photographerUrl: string;
  unsplashUrl: string;
};

export default function PlanPage() {
  const [destination, setDestination] = useState("");
  const [departureCity, setDepartureCity] = useState("");
  const [startDate, setStartDate] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [travelers, setTravelers] = useState("");
  const [travelStyle, setTravelStyle] = useState("budget");
  const [interests, setInterests] = useState("");

  const [tripPlan, setTripPlan] = useState<TripPlan | null>(null);
  const [destinationImage, setDestinationImage] =
    useState<DestinationImage | null>(null);

  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const formRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLElement>(null);

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setIsLoading(true);
    setTripPlan(null);
    setDestinationImage(null);
    setErrorMessage("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          destination,
          departureCity,
          startDate,
          days,
          budget,
          travelers,
          travelStyle,
          interests,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setErrorMessage(
          result.message ||
            "Something went wrong. Please try again."
        );
        return;
      }

      setTripPlan(result.tripPlan);
      setDestinationImage(result.destinationImage || null);

      setTimeout(() => {
        resultRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 100);
    } catch (error) {
      console.error("Frontend request error:", error);

      setErrorMessage(
        "Unable to contact the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleNewTrip() {
    setDestination("");
    setDepartureCity("");
    setStartDate("");
    setDays("");
    setBudget("");
    setTravelers("");
    setTravelStyle("budget");
    setInterests("");

    setTripPlan(null);
    setDestinationImage(null);
    setErrorMessage("");

    setTimeout(() => {
      formRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 100);
  }

  return (
    <main
      className="min-h-screen bg-black bg-cover bg-center bg-fixed px-6 py-10 text-white"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.68), rgba(0,0,0,0.82)), url('/plan-background.png')",
      }}
    >
      <div className="mx-auto w-full max-w-6xl">
        <h1 className="mb-3 text-center text-4xl font-bold sm:text-5xl">
          🌍 Plan Your Trip
        </h1>

        <p className="mb-10 text-center text-zinc-400">
          Enter your travel information and let AI create a detailed
          itinerary.
        </p>

        <div
          ref={formRef}
          className="mx-auto max-w-2xl scroll-mt-8 rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8"
        >
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Destination
              </label>

              <input
                type="text"
                value={destination}
                onChange={(event) =>
                  setDestination(event.target.value)
                }
                placeholder="Paris"
                maxLength={TRIP_LIMITS.placeLength}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Departure City
              </label>

              <input
                type="text"
                value={departureCity}
                onChange={(event) =>
                  setDepartureCity(event.target.value)
                }
                placeholder="New York"
                maxLength={TRIP_LIMITS.placeLength}
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Trip Start Date
              </label>

              <input
                type="date"
                value={startDate}
                onChange={(event) =>
                  setStartDate(event.target.value)
                }
                className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 text-white outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Number of Days
                </label>

                <input
                  type="number"
                  min="1"
                  max={TRIP_LIMITS.days}
                  value={days}
                  onChange={(event) =>
                    setDays(event.target.value)
                  }
                  placeholder="5"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Budget ($)
                </label>

                <input
                  type="number"
                  min="1"
                  max={TRIP_LIMITS.budget}
                  value={budget}
                  onChange={(event) =>
                    setBudget(event.target.value)
                  }
                  placeholder="3000"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Number of Travelers
                </label>

                <input
                  type="number"
                  min="1"
                  max={TRIP_LIMITS.travelers}
                  value={travelers}
                  onChange={(event) =>
                    setTravelers(event.target.value)
                  }
                  placeholder="2"
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-zinc-300">
                  Travel Style
                </label>

                <select
                  value={travelStyle}
                  onChange={(event) =>
                    setTravelStyle(event.target.value)
                  }
                  className="w-full rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                >
                  <option value="budget">Budget</option>
                  <option value="luxury">Luxury</option>
                  <option value="adventure">Adventure</option>
                  <option value="family">Family</option>
                  <option value="romantic">Romantic</option>
                  <option value="relaxing">Relaxing</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-300">
                Interests and Preferences
              </label>

              <textarea
                value={interests}
                onChange={(event) =>
                  setInterests(event.target.value)
                }
                placeholder="Museums, beaches, local food, shopping, history, nightlife..."
                maxLength={TRIP_LIMITS.interestsLength}
                rows={4}
                className="w-full resize-none rounded-xl border border-zinc-700 bg-zinc-900 p-4 outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-blue-600 p-4 text-lg font-bold transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isLoading
                ? "⏳ Creating your detailed trip..."
                : "✨ Generate My Trip"}
            </button>
          </form>
        </div>

        {errorMessage && (
          <div className="mx-auto mt-8 max-w-2xl rounded-xl border border-red-800 bg-red-950/50 p-5 text-red-200">
            {errorMessage}
          </div>
        )}

        {tripPlan && (
          <section
            ref={resultRef}
            className="mt-12 scroll-mt-8 space-y-8"
          >
            <TripHero
              tripPlan={tripPlan}
              destinationImage={destinationImage}
            />

            <WeatherForecast
              destination={tripPlan.destination}
            />

            <div>
              <h2 className="mb-6 text-3xl font-bold">
                📅 Detailed Daily Itinerary
              </h2>

              <div className="space-y-8">
                {tripPlan.days.map((tripDay) => (
                  <article
                    key={tripDay.day}
                    className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8"
                  >
                    <div className="mb-7 flex flex-col gap-4 border-b border-zinc-800 pb-6 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
                          Day {tripDay.day}
                        </p>

                        <p className="mt-1 text-sm font-medium text-zinc-400">
                          🗓️ {tripDay.date}
                        </p>

                        <h3 className="mt-2 text-2xl font-bold">
                          {tripDay.title}
                        </h3>
                      </div>

                      <div className="rounded-full bg-emerald-950 px-4 py-2 text-sm font-semibold text-emerald-300">
                        Estimated total: {tripDay.estimatedCost}
                      </div>
                    </div>

                    <div className="space-y-5">
                      <DetailedActivityCard
                        icon="☀️"
                        period="Morning"
                        activity={tripDay.morning}
                      />

                      <DetailedActivityCard
                        icon="🌤️"
                        period="Afternoon"
                        activity={tripDay.afternoon}
                      />

                      <DetailedActivityCard
                        icon="🌙"
                        period="Evening"
                        activity={tripDay.evening}
                      />
                    </div>

                    <div className="mt-8">
                      <h4 className="mb-5 text-2xl font-bold">
                        🍽️ Breakfast, Lunch and Dinner
                      </h4>

                      <div className="grid gap-5 lg:grid-cols-3">
                        <MealCard
                          icon="🥐"
                          title="Breakfast"
                          meal={tripDay.meals.breakfast}
                        />

                        <MealCard
                          icon="🥗"
                          title="Lunch"
                          meal={tripDay.meals.lunch}
                        />

                        <MealCard
                          icon="🍽️"
                          title="Dinner"
                          meal={tripDay.meals.dinner}
                        />
                      </div>
                    </div>

                    <div className="mt-8 grid gap-5 lg:grid-cols-2">
                      <AdviceCard
                        icon="🚇"
                        title="Daily Transportation Summary"
                        text={tripDay.dailyTransportationSummary}
                      />

                      <AdviceCard
                        icon="🌧️"
                        title="Backup Plan"
                        text={tripDay.backupPlan}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-2">
              <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
                <h2 className="mb-5 text-2xl font-bold">
                  💰 Budget Breakdown
                </h2>

                <div className="space-y-4">
                  <BudgetRow
                    label="Transportation"
                    value={
                      tripPlan.budgetBreakdown.transportation
                    }
                  />

                  <BudgetRow
                    label="Accommodation"
                    value={
                      tripPlan.budgetBreakdown.accommodation
                    }
                  />

                  <BudgetRow
                    label="Food"
                    value={tripPlan.budgetBreakdown.food}
                  />

                  <BudgetRow
                    label="Activities"
                    value={
                      tripPlan.budgetBreakdown.activities
                    }
                  />

                  <BudgetRow
                    label="Emergency Reserve"
                    value={
                      tripPlan.budgetBreakdown.emergencyReserve
                    }
                  />
                </div>
              </section>

              <AdviceCard
                icon="🚕"
                title="Transportation Advice"
                text={tripPlan.transportationAdvice}
              />
            </div>

            <AdviceCard
              icon="🏨"
              title="Where to Stay"
              text={tripPlan.accommodationAdvice}
            />

            <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
              <h2 className="mb-5 text-2xl font-bold">
                💡 Important Travel Tips
              </h2>

              <ul className="space-y-3">
                {tripPlan.travelTips.map((tip, index) => (
                  <li
                    key={`${tip}-${index}`}
                    className="flex gap-3 rounded-xl bg-zinc-900 p-4 text-zinc-300"
                  >
                    <span className="font-bold text-blue-400">
                      ✓
                    </span>

                    <span>{tip}</span>
                  </li>
                ))}
              </ul>
            </section>

            <div className="flex justify-center pt-4">
              <button
                type="button"
                onClick={handleNewTrip}
                className="rounded-xl border border-zinc-700 bg-zinc-900 px-8 py-4 text-lg font-bold transition hover:border-blue-500 hover:bg-zinc-800"
              >
                🌍 Plan Another Trip
              </button>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

type TripHeroProps = {
  tripPlan: TripPlan;
  destinationImage: DestinationImage | null;
};

function TripHero({
  tripPlan,
  destinationImage,
}: TripHeroProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
      {destinationImage && (
        <div className="relative">
          {/* Unsplash requires its photos to load from its own servers. */}
          <Image
            src={destinationImage.imageUrl}
            alt={destinationImage.altText}
            width={1080}
            height={720}
            loading="eager"
            unoptimized
            className="h-72 w-full object-cover sm:h-96"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

          <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8">
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-300">
              Your AI Travel Plan
            </p>

            <h2 className="text-3xl font-bold text-white sm:text-5xl">
              {tripPlan.title}
            </h2>
          </div>

          <p className="absolute right-3 top-3 rounded-lg bg-black/70 px-3 py-2 text-xs text-zinc-200">
            Photo by{" "}
            <a
              href={destinationImage.photographerUrl}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-white"
            >
              {destinationImage.photographerName}
            </a>{" "}
            on{" "}
            <a
              href={destinationImage.unsplashUrl}
              target="_blank"
              rel="noreferrer"
              className="underline hover:text-white"
            >
              Unsplash
            </a>
          </p>
        </div>
      )}

      <div className="p-6 sm:p-8">
        {!destinationImage && (
          <>
            <p className="mb-2 text-sm font-semibold uppercase tracking-widest text-blue-400">
              Your AI Travel Plan
            </p>

            <h2 className="mb-4 text-3xl font-bold sm:text-4xl">
              {tripPlan.title}
            </h2>
          </>
        )}

        <p className="leading-7 text-zinc-300">
          {tripPlan.summary}
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <InfoCard
            label="Destination"
            value={tripPlan.destination}
            icon="📍"
          />

          <InfoCard
            label="Departure"
            value={tripPlan.departureCity}
            icon="✈️"
          />

          <InfoCard
            label="Start Date"
            value={tripPlan.startDate}
            icon="🗓️"
          />

          <InfoCard
            label="Travelers"
            value={tripPlan.travelers}
            icon="👥"
          />

          <InfoCard
            label="Budget"
            value={tripPlan.totalBudget}
            icon="💵"
          />

          <InfoCard
            label="Style"
            value={tripPlan.travelStyle}
            icon="✨"
          />
        </div>
      </div>
    </div>
  );
}

type InfoCardProps = {
  label: string;
  value: string;
  icon: string;
};

function InfoCard({
  label,
  value,
  icon,
}: InfoCardProps) {
  return (
    <div className="rounded-xl border border-zinc-800 bg-black/40 p-4">
      <div className="mb-2 text-xl">{icon}</div>

      <p className="text-xs uppercase tracking-wider text-zinc-500">
        {label}
      </p>

      <p className="mt-1 font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

type DetailedActivityCardProps = {
  icon: string;
  period: string;
  activity: Activity;
};

function DetailedActivityCard({
  icon,
  period,
  activity,
}: DetailedActivityCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 sm:p-6">
      <div className="mb-5 flex flex-col gap-3 border-b border-zinc-700 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            {icon} {period}
          </p>

          <h4 className="mt-2 text-xl font-bold">
            {activity.activity}
          </h4>

          <p className="mt-1 text-sm text-zinc-400">
            📍 {activity.location}
          </p>
        </div>

        <div className="rounded-lg bg-black/40 px-4 py-2 text-sm">
          🕐 {activity.time}
        </div>
      </div>

      <p className="leading-7 text-zinc-300">
        {activity.details}
      </p>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <DetailBox
          label="Duration"
          value={activity.duration}
          icon="⏱️"
        />

        <DetailBox
          label="Estimated Cost"
          value={activity.estimatedCost}
          icon="💵"
        />
      </div>

      <div className="mt-4 space-y-4">
        <DetailSection
          icon="🚇"
          title="How to Get There"
          text={activity.transportation}
        />

        <DetailSection
          icon="🎟️"
          title="Booking Advice"
          text={activity.bookingAdvice}
        />

        <TripMap
          title={activity.activity}
          mapQuery={activity.mapQuery}
        />
      </div>
    </section>
  );
}

type MealCardProps = {
  icon: string;
  title: string;
  meal: Meal;
};

function MealCard({
  icon,
  title,
  meal,
}: MealCardProps) {
  return (
    <section className="rounded-xl border border-orange-900/60 bg-orange-950/20 p-5">
      <p className="text-sm font-semibold uppercase tracking-widest text-orange-300">
        {icon} {title}
      </p>

      <h4 className="mt-2 text-xl font-bold text-white">
        {meal.restaurant}
      </h4>

      <p className="mt-1 text-sm text-zinc-400">
        📍 {meal.neighborhood}
      </p>

      <div className="mt-4 space-y-3 text-sm text-zinc-300">
        <MealDetail label="Time" value={meal.time} />

        <MealDetail
          label="Cuisine"
          value={meal.cuisine}
        />

        <MealDetail
          label="What to order"
          value={meal.recommendedOrder}
        />

        <MealDetail
          label="Estimated cost"
          value={meal.estimatedCost}
        />

        <MealDetail
          label="Reservation"
          value={meal.reservationAdvice}
        />
      </div>

      <div className="mt-4 rounded-lg bg-black/30 p-4">
        <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-orange-300">
          🚶 How to get there
        </p>

        <p className="leading-6 text-zinc-300">
          {meal.transportation}
        </p>
      </div>

      <div className="mt-4">
        <TripMap
          title={meal.restaurant}
          mapQuery={meal.mapQuery}
        />
      </div>
    </section>
  );
}

type MealDetailProps = {
  label: string;
  value: string;
};

function MealDetail({
  label,
  value,
}: MealDetailProps) {
  return (
    <div>
      <span className="font-semibold text-white">
        {label}:
      </span>{" "}
      <span>{value}</span>
    </div>
  );
}

type DetailBoxProps = {
  label: string;
  value: string;
  icon: string;
};

function DetailBox({
  label,
  value,
  icon,
}: DetailBoxProps) {
  return (
    <div className="rounded-xl border border-zinc-700 bg-black/30 p-4">
      <p className="text-xs uppercase tracking-wider text-zinc-500">
        {icon} {label}
      </p>

      <p className="mt-2 font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

type DetailSectionProps = {
  icon: string;
  title: string;
  text: string;
};

function DetailSection({
  icon,
  title,
  text,
}: DetailSectionProps) {
  return (
    <div className="rounded-xl border border-zinc-700 bg-black/30 p-4">
      <h5 className="mb-2 font-bold text-white">
        {icon} {title}
      </h5>

      <p className="leading-7 text-zinc-300">
        {text}
      </p>
    </div>
  );
}

type AdviceCardProps = {
  icon: string;
  title: string;
  text: string;
};

function AdviceCard({
  icon,
  title,
  text,
}: AdviceCardProps) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
      <h2 className="mb-4 text-2xl font-bold">
        {icon} {title}
      </h2>

      <p className="leading-7 text-zinc-300">
        {text}
      </p>
    </section>
  );
}

type BudgetRowProps = {
  label: string;
  value: string;
};

function BudgetRow({
  label,
  value,
}: BudgetRowProps) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-zinc-800 pb-4 last:border-none last:pb-0">
      <span className="text-zinc-400">
        {label}
      </span>

      <span className="text-right font-semibold text-white">
        {value}
      </span>
    </div>
  );
}