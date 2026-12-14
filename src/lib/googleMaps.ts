import { importLibrary, setOptions } from "@googlemaps/js-api-loader";

let configuredApiKey: string | null = null;
let mapsLibraryPromise: Promise<google.maps.MapsLibrary> | null = null;
let placesLibraryPromise: Promise<google.maps.PlacesLibrary> | null = null;

function configureGoogleMaps(apiKey: string): void {
  const normalizedKey = apiKey.trim();
  if (!normalizedKey) throw new Error("A Google Maps API key is required.");
  if (configuredApiKey && configuredApiKey !== normalizedKey) {
    throw new Error("Google Maps was already configured with a different API key.");
  }
  if (configuredApiKey) return;

  setOptions({ key: normalizedKey, v: "weekly" });
  configuredApiKey = normalizedKey;
}

export function loadGoogleMapsLibrary(apiKey: string): Promise<google.maps.MapsLibrary> {
  configureGoogleMaps(apiKey);
  mapsLibraryPromise ??= importLibrary("maps");
  return mapsLibraryPromise;
}

export async function loadGooglePlacesLibrary(apiKey: string): Promise<google.maps.PlacesLibrary> {
  configureGoogleMaps(apiKey);
  await loadGoogleMapsLibrary(apiKey);
  placesLibraryPromise ??= importLibrary("places");
  return placesLibraryPromise;
}
