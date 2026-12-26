import { z } from "zod";
import {
  createRateLimiter,
  getClientKey,
  readJsonBody,
} from "@/lib/api-guard";

const MAX_BODY_BYTES = 1_000;

const checkClientLimit = createRateLimiter({
  limit: 30,
  windowMs: 60 * 1000,
});

const Coordinates = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

type WeatherApiResponse = {
    current?: {
      temperature_2m: number;
      weather_code: number;
    };
  
    daily?: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
      temperature_2m_min: number[];
    };
  
    error?: boolean;
    reason?: string;
  };
  
  export async function POST(request: Request) {
    try {
      const body = await readJsonBody(request, MAX_BODY_BYTES);
  
      if (!body.ok) {
        return Response.json(
          { error: body.message },
          { status: body.status }
        );
      }
  
      const coordinates = Coordinates.safeParse(body.data);
  
      if (!coordinates.success) {
        return Response.json(
          {
            error: "Valid latitude and longitude are required.",
          },
          {
            status: 400,
          }
        );
      }
  
      const retryAfter = checkClientLimit(getClientKey(request));
  
      if (retryAfter > 0) {
        return Response.json(
          {
            error:
              "Too many weather requests. Please wait a minute and try again.",
          },
          {
            status: 429,
            headers: { "Retry-After": String(retryAfter) },
          }
        );
      }
  
      const { latitude, longitude } = coordinates.data;
  
      const parameters = new URLSearchParams({
        latitude: latitude.toString(),
        longitude: longitude.toString(),
        current: [
          "temperature_2m",
          "weather_code",
        ].join(","),
        daily: [
          "weather_code",
          "temperature_2m_max",
          "temperature_2m_min",
        ].join(","),
        temperature_unit: "fahrenheit",
        timezone: "auto",
        forecast_days: "7",
      });
  
      const weatherUrl =
        `https://api.open-meteo.com/v1/forecast?${parameters.toString()}`;
  
      const weatherResponse = await fetch(weatherUrl, {
        cache: "no-store",
      });
  
      if (!weatherResponse.ok) {
        const errorText = await weatherResponse.text();
  
        console.error(
          "Open-Meteo request failed:",
          weatherResponse.status,
          errorText
        );
  
        return Response.json(
          {
            error: "The weather provider could not load the forecast.",
          },
          {
            status: 502,
          }
        );
      }
  
      const weatherData =
        (await weatherResponse.json()) as WeatherApiResponse;
  
      if (
        !weatherData.daily ||
        !weatherData.current
      ) {
        return Response.json(
          {
            error:
              weatherData.reason ||
              "The weather provider returned incomplete information.",
          },
          {
            status: 502,
          }
        );
      }
  
      return Response.json({
        current: {
          temperature_2m:
            weatherData.current.temperature_2m,
  
          weathercode:
            weatherData.current.weather_code,
        },
  
        daily: {
          time: weatherData.daily.time,
  
          weathercode:
            weatherData.daily.weather_code,
  
          temperature_2m_max:
            weatherData.daily.temperature_2m_max,
  
          temperature_2m_min:
            weatherData.daily.temperature_2m_min,
        },
      });
    } catch (error) {
      console.error("Weather API route error:", error);
  
      return Response.json(
        {
          error: "Unable to load weather.",
        },
        {
          status: 500,
        }
      );
    }
  }