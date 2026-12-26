"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  GoogleMap,
  useJsApiLoader,
  type Libraries,
} from "@react-google-maps/api";

type MapPosition = {
  lat: number;
  lng: number;
};

type GeocodeResult = {
  query: string;
  position: MapPosition | null;
  formattedAddress: string;
  error: string;
};

type TripMapProps = {
  mapQuery?: string;
  destination?: string;
  title?: string;
  defaultOpen?: boolean;
};

const libraries: Libraries = ["marker"];

const mapContainerStyle = {
  width: "100%",
  height: "400px",
};

export default function TripMap({
  mapQuery,
  destination,
  title,
  defaultOpen = false,
}: TripMapProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [geocodeResult, setGeocodeResult] =
    useState<GeocodeResult | null>(null);

  const [map, setMap] =
    useState<google.maps.Map | null>(null);

  const markerRef =
    useRef<google.maps.marker.AdvancedMarkerElement | null>(
      null
    );

  const searchQuery = useMemo(() => {
    return mapQuery || destination || "";
  }, [mapQuery, destination]);

  const mapTitle =
    title || destination || mapQuery || "Trip location";

  const apiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

  const { isLoaded, loadError } = useJsApiLoader({
    id: "google-map-script",
    googleMapsApiKey: apiKey,
    libraries,
  });

  useEffect(() => {
    if (!isLoaded || !searchQuery) {
      return;
    }

    let isCancelled = false;

    const geocoder = new google.maps.Geocoder();

    geocoder.geocode(
      {
        address: searchQuery,
      },
      (results, status) => {
        if (isCancelled) {
          return;
        }

        if (
          status !== google.maps.GeocoderStatus.OK ||
          !results ||
          results.length === 0
        ) {
          console.error(
            "Google Maps geocoding failed:",
            status,
            searchQuery
          );

          setGeocodeResult({
            query: searchQuery,
            position: null,
            formattedAddress: "",
            error: "Google Maps could not find this location.",
          });

          return;
        }

        const bestResult = results[0];
        const location = bestResult.geometry.location;

        setGeocodeResult({
          query: searchQuery,
          position: {
            lat: location.lat(),
            lng: location.lng(),
          },
          formattedAddress: bestResult.formatted_address,
          error: "",
        });
      }
    );

    return () => {
      isCancelled = true;
    };
  }, [isLoaded, searchQuery]);

  // Ignore a result that belongs to a previous search.
  const currentResult =
    geocodeResult?.query === searchQuery ? geocodeResult : null;

  const position = currentResult?.position ?? null;
  const formattedAddress = currentResult?.formattedAddress ?? "";
  const geocodingError = currentResult?.error ?? "";
  const isFindingLocation =
    isLoaded && searchQuery !== "" && currentResult === null;

  useEffect(() => {
    if (!map || !position || !isOpen) {
      return;
    }

    if (markerRef.current) {
      markerRef.current.map = null;
      markerRef.current = null;
    }

    markerRef.current =
      new google.maps.marker.AdvancedMarkerElement({
        map,
        position,
        title: mapTitle,
      });

    return () => {
      if (markerRef.current) {
        markerRef.current.map = null;
        markerRef.current = null;
      }
    };
  }, [map, position, isOpen, mapTitle]);

  const googleMapsUrl = useMemo(() => {
    return (
      "https://www.google.com/maps/search/" +
      "?api=1&query=" +
      encodeURIComponent(searchQuery)
    );
  }, [searchQuery]);

  if (!apiKey) {
    return (
      <div className="rounded-xl border border-red-800 bg-red-950/40 p-5 text-red-200">
        Google Maps API key is missing. Check
        NEXT_PUBLIC_GOOGLE_MAPS_API_KEY in .env.local.
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="rounded-xl border border-red-800 bg-red-950/40 p-5 text-red-200">
        Google Maps could not load. Check your API key,
        enabled APIs, and website restrictions.
      </div>
    );
  }

  if (!isLoaded) {
    return (
      <div className="flex min-h-24 items-center justify-center rounded-xl border border-zinc-700 bg-black/30 p-5 text-zinc-400">
        Loading Google Maps...
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-xl border border-zinc-700 bg-black/30">
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-400">
            📍 Google Maps Location
          </p>

          <h4 className="mt-1 font-bold text-white">
            {mapTitle}
          </h4>

          {formattedAddress ? (
            <p className="mt-2 text-sm text-zinc-400">
              {formattedAddress}
            </p>
          ) : (
            <p className="mt-2 text-sm text-zinc-500">
              {searchQuery}
            </p>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() =>
              setIsOpen((current) => !current)
            }
            className="rounded-lg border border-blue-500 bg-blue-600/10 px-4 py-2 text-sm font-semibold text-blue-300 transition hover:bg-blue-600 hover:text-white"
          >
            {isOpen ? "Hide Map" : "Show on Map"}
          </button>

          <a
            href={googleMapsUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-lg border border-zinc-600 bg-zinc-900 px-4 py-2 text-sm font-semibold text-zinc-200 transition hover:border-zinc-400 hover:bg-zinc-800"
          >
            Open in Google Maps ↗
          </a>
        </div>
      </div>

      {isOpen && (
        <div className="border-t border-zinc-700">
          {isFindingLocation && (
            <div className="flex h-[400px] items-center justify-center text-zinc-400">
              Finding {mapTitle}...
            </div>
          )}

          {!isFindingLocation && geocodingError && (
            <div className="flex h-40 items-center justify-center p-6 text-center text-red-300">
              {geocodingError}
            </div>
          )}

          {!isFindingLocation &&
            !geocodingError &&
            position && (
              <GoogleMap
                mapContainerStyle={mapContainerStyle}
                center={position}
                zoom={16}
                onLoad={(loadedMap) => {
                  setMap(loadedMap);
                }}
                onUnmount={() => {
                  if (markerRef.current) {
                    markerRef.current.map = null;
                    markerRef.current = null;
                  }

                  setMap(null);
                }}
                options={{
                  mapId: "DEMO_MAP_ID",
                  streetViewControl: false,
                  mapTypeControl: false,
                  fullscreenControl: true,
                  zoomControl: true,
                }}
              />
            )}
        </div>
      )}
    </section>
  );
}