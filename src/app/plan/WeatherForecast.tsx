"use client";

import { useEffect, useState } from "react";
import {
  useJsApiLoader,
  type Libraries,
} from "@react-google-maps/api";

const libraries: Libraries = ["marker"];

type WeatherDay = {
  date: string;
  weatherCode: number;
  maximumTemperature: number;
  minimumTemperature: number;
};

type OpenMeteoResponse = {
  daily?: {
    time: string[];
    weathercode: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
  current?: {
    temperature_2m: number;
    weathercode: number;
  };
  error?: string;
};

type WeatherForecastProps = {
  destination: string;
};

type WeatherDescription = {
  icon: string;
  label: string;
};

function getWeatherDescription(
  weatherCode: number
): WeatherDescription {
  if (weatherCode === 0) {
    return {
      icon: "☀️",
      label: "Clear sky",
    };
  }

  if ([1, 2].includes(weatherCode)) {
    return {
      icon: "🌤️",
      label: "Partly cloudy",
    };
  }

  if (weatherCode === 3) {
    return {
      icon: "☁️",
      label: "Cloudy",
    };
  }

  if ([45, 48].includes(weatherCode)) {
    return {
      icon: "🌫️",
      label: "Foggy",
    };
  }

  if ([51, 53, 55, 56, 57].includes(weatherCode)) {
    return {
      icon: "🌦️",
      label: "Drizzle",
    };
  }

  if ([61, 63, 65, 66, 67].includes(weatherCode)) {
    return {
      icon: "🌧️",
      label: "Rain",
    };
  }

  if ([71, 73, 75, 77].includes(weatherCode)) {
    return {
      icon: "❄️",
      label: "Snow",
    };
  }

  if ([80, 81, 82].includes(weatherCode)) {
    return {
      icon: "🌦️",
      label: "Rain showers",
    };
  }

  if ([85, 86].includes(weatherCode)) {
    return {
      icon: "🌨️",
      label: "Snow showers",
    };
  }

  if ([95, 96, 99].includes(weatherCode)) {
    return {
      icon: "⛈️",
      label: "Thunderstorm",
    };
  }

  return {
    icon: "🌤️",
    label: "Mixed weather",
  };
}

function formatDate(dateText: string) {
  const date = new Date(`${dateText}T12:00:00`);

  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default function WeatherForecast({
  destination,
}: WeatherForecastProps) {
  const [weatherDays, setWeatherDays] = useState<
    WeatherDay[]
  >([]);

  const [currentTemperature, setCurrentTemperature] =
    useState<number | null>(null);

  const [currentWeatherCode, setCurrentWeatherCode] =
    useState<number | null>(null);

  const [matchedAddress, setMatchedAddress] =
    useState("");

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  const apiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey,
    libraries,
  });

  useEffect(() => {
    if (!isLoaded || !destination) {
      return;
    }

    let isCancelled = false;

    async function loadWeather() {
      try {
        setIsLoading(true);
        setErrorMessage("");
        setWeatherDays([]);
        setCurrentTemperature(null);
        setCurrentWeatherCode(null);
        setMatchedAddress("");

        const geocoder = new google.maps.Geocoder();

        geocoder.geocode(
          {
            address: destination,
          },
          async (results, status) => {
            if (isCancelled) {
              return;
            }

            if (
              status !== google.maps.GeocoderStatus.OK ||
              !results ||
              results.length === 0
            ) {
              setErrorMessage(
                "The destination could not be found for weather information."
              );

              setIsLoading(false);
              return;
            }

            try {
              const firstResult = results[0];
              const location =
                firstResult.geometry.location;

              setMatchedAddress(
                firstResult.formatted_address
              );

              const response = await fetch("/api/weather", {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  latitude: location.lat(),
                  longitude: location.lng(),
                }),
              });

              const data =
                (await response.json()) as OpenMeteoResponse;

              if (isCancelled) {
                return;
              }

              if (!response.ok || data.error) {
                setErrorMessage(
                  data.error ||
                    "The weather forecast could not be loaded."
                );

                setIsLoading(false);
                return;
              }

              if (!data.daily) {
                setErrorMessage(
                  "The weather service returned incomplete information."
                );

                setIsLoading(false);
                return;
              }

              const formattedWeather =
                data.daily.time.map((date, index) => ({
                  date,
                  weatherCode:
                    data.daily?.weathercode[index] ?? 0,
                  maximumTemperature:
                    data.daily?.temperature_2m_max[
                      index
                    ] ?? 0,
                  minimumTemperature:
                    data.daily?.temperature_2m_min[
                      index
                    ] ?? 0,
                }));

              setWeatherDays(formattedWeather);

              setCurrentTemperature(
                data.current?.temperature_2m ?? null
              );

              setCurrentWeatherCode(
                data.current?.weathercode ?? null
              );

              setIsLoading(false);
            } catch (error) {
              console.error(
                "Weather request error:",
                error
              );

              if (!isCancelled) {
                setErrorMessage(
                  "The weather forecast could not be loaded."
                );

                setIsLoading(false);
              }
            }
          }
        );
      } catch (error) {
        console.error(
          "Weather component error:",
          error
        );

        if (!isCancelled) {
          setErrorMessage(
            "The weather forecast could not be loaded."
          );

          setIsLoading(false);
        }
      }
    }

    loadWeather();

    return () => {
      isCancelled = true;
    };
  }, [destination, isLoaded]);

  if (!apiKey) {
    return (
      <section className="rounded-2xl border border-red-800 bg-red-950/40 p-6 text-red-200">
        Google Maps API key is missing.
      </section>
    );
  }

  if (loadError) {
    return (
      <section className="rounded-2xl border border-red-800 bg-red-950/40 p-6 text-red-200">
        Google Maps could not locate the destination for
        the weather forecast.
      </section>
    );
  }

  if (!isLoaded || isLoading) {
    return (
      <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
        <h2 className="text-2xl font-bold">
          🌤️ Live Weather
        </h2>

        <p className="mt-3 text-zinc-400">
          Loading weather for {destination}...
        </p>
      </section>
    );
  }

  if (errorMessage) {
    return (
      <section className="rounded-2xl border border-red-800 bg-red-950/30 p-6">
        <h2 className="text-2xl font-bold text-white">
          🌤️ Live Weather
        </h2>

        <p className="mt-3 text-red-200">
          {errorMessage}
        </p>
      </section>
    );
  }

  const currentDescription =
    currentWeatherCode !== null
      ? getWeatherDescription(currentWeatherCode)
      : null;

  return (
    <section className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6 sm:p-8">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Live forecast
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            🌤️ Weather for {destination}
          </h2>

          {matchedAddress && (
            <p className="mt-2 text-sm text-zinc-400">
              📍 {matchedAddress}
            </p>
          )}
        </div>

        {currentTemperature !== null &&
          currentDescription && (
            <div className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-4">
              <p className="text-sm text-zinc-400">
                Current weather
              </p>

              <div className="mt-2 flex items-center gap-3">
                <span className="text-4xl">
                  {currentDescription.icon}
                </span>

                <div>
                  <p className="text-2xl font-bold">
                    {Math.round(currentTemperature)}°F
                  </p>

                  <p className="text-sm text-zinc-400">
                    {currentDescription.label}
                  </p>
                </div>
              </div>
            </div>
          )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {weatherDays.map((weatherDay) => {
          const description = getWeatherDescription(
            weatherDay.weatherCode
          );

          return (
            <article
              key={weatherDay.date}
              className="rounded-xl border border-zinc-800 bg-zinc-900 p-5"
            >
              <p className="font-semibold text-white">
                {formatDate(weatherDay.date)}
              </p>

              <div className="mt-4 text-4xl">
                {description.icon}
              </div>

              <p className="mt-3 text-sm text-zinc-400">
                {description.label}
              </p>

              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wider text-zinc-500">
                    High
                  </p>

                  <p className="mt-1 text-xl font-bold">
                    {Math.round(
                      weatherDay.maximumTemperature
                    )}
                    °F
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs uppercase tracking-wider text-zinc-500">
                    Low
                  </p>

                  <p className="mt-1 text-xl font-bold text-zinc-300">
                    {Math.round(
                      weatherDay.minimumTemperature
                    )}
                    °F
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <p className="mt-5 text-xs text-zinc-500">
        Live forecast provided by Open-Meteo. Weather can
        change, so verify conditions before outdoor
        activities.
      </p>
    </section>
  );
}