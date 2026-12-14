import { loadGooglePlacesLibrary } from "@/lib/googleMaps";
import { distanceInKm, type Coordinates } from "@/lib/proximity";

const MAX_SEARCH_RADIUS_KM = 50;
const MAX_RESULTS = 20;
const MIN_RESULTS = 5;
const INCLUDED_TYPES = [
  "bar",
  "bar_and_grill",
  "beer_garden",
  "brewery",
  "brewpub",
  "cafe",
  "cocktail_bar",
  "coffee_shop",
  "comedy_club",
  "concert_hall",
  "dance_hall",
  "event_venue",
  "gastropub",
  "hookah_bar",
  "irish_pub",
  "karaoke",
  "live_music_venue",
  "lounge_bar",
  "night_club",
  "pub",
  "restaurant",
  "sports_bar",
  "wine_bar",
];
const DRINK_TYPES = new Set([
  "bar",
  "bar_and_grill",
  "beer_garden",
  "brewery",
  "brewpub",
  "cocktail_bar",
  "gastropub",
  "hookah_bar",
  "irish_pub",
  "lounge_bar",
  "night_club",
  "pub",
  "sports_bar",
  "wine_bar",
]);
const FOOD_TYPES = new Set([
  "bar_and_grill",
  "beer_garden",
  "brewpub",
  "cafe",
  "coffee_shop",
  "gastropub",
  "restaurant",
]);

export interface NearbyGooglePlace {
  id: string;
  name: string;
  address: string;
  coordinates: { lat: number; lng: number };
  types: string[];
}

export interface NearbyGooglePlacesResult {
  places: NearbyGooglePlace[];
  insideRadiusCount: number;
}

export function isDrinkPlace(place: Pick<NearbyGooglePlace, "types">): boolean {
  return place.types.some((type) => DRINK_TYPES.has(type));
}

export function isFoodPlace(place: Pick<NearbyGooglePlace, "types">): boolean {
  return place.types.some((type) => FOOD_TYPES.has(type));
}

function toNearbyGooglePlaces(places: google.maps.places.Place[]): NearbyGooglePlace[] {
  return places.flatMap((place) => {
    const location = place.location;
    const name = place.displayName?.trim();
    if (!location || !name) return [];

    return [{
      id: place.id,
      name,
      address: place.formattedAddress?.trim() ?? "",
      coordinates: location.toJSON(),
      types: place.types ?? [],
    }];
  });
}

function rankPlaces(
  places: readonly NearbyGooglePlace[],
  origin: Coordinates,
): NearbyGooglePlace[] {
  return [...places].sort(
    (first, second) =>
      distanceInKm(origin, first.coordinates) - distanceInKm(origin, second.coordinates),
  );
}

export function selectNearbyGooglePlaces(
  insideRadius: readonly NearbyGooglePlace[],
  expandedRadius: readonly NearbyGooglePlace[],
  origin: Coordinates,
): NearbyGooglePlacesResult {
  const inside = rankPlaces(
    [...new Map(insideRadius.map((place) => [place.id, place])).values()],
    origin,
  );
  if (inside.length >= MIN_RESULTS) {
    return { places: inside, insideRadiusCount: inside.length };
  }

  const uniquePlaces = new Map<string, NearbyGooglePlace>();
  [...inside, ...expandedRadius].forEach((place) => uniquePlaces.set(place.id, place));
  const nearest = rankPlaces([...uniquePlaces.values()], origin);

  return {
    places: nearest.slice(0, Math.max(inside.length, MIN_RESULTS)),
    insideRadiusCount: inside.length,
  };
}

async function searchPlaces(
  apiKey: string,
  origin: Coordinates,
  radiusKm: number,
  language: string,
): Promise<NearbyGooglePlace[]> {
  const { Place, SearchNearbyRankPreference } = await loadGooglePlacesLibrary(apiKey);
  const { places } = await Place.searchNearby({
    fields: ["id", "displayName", "formattedAddress", "location", "types"],
    includedTypes: INCLUDED_TYPES,
    language,
    locationRestriction: {
      center: { lat: origin.latitude, lng: origin.longitude },
      radius: radiusKm * 1000,
    },
    maxResultCount: MAX_RESULTS,
    rankPreference: SearchNearbyRankPreference.DISTANCE,
    region: "IL",
  });

  return toNearbyGooglePlaces(places);
}

export async function searchNearbyGooglePlaces(
  apiKey: string,
  origin: Coordinates,
  radiusKm: number,
  language: string,
): Promise<NearbyGooglePlacesResult> {
  const insideRadiusPlaces = await searchPlaces(apiKey, origin, radiusKm, language);
  if (insideRadiusPlaces.length >= MIN_RESULTS || radiusKm >= MAX_SEARCH_RADIUS_KM) {
    return selectNearbyGooglePlaces(insideRadiusPlaces, [], origin);
  }

  const expandedRadiusPlaces = await searchPlaces(
    apiKey,
    origin,
    MAX_SEARCH_RADIUS_KM,
    language,
  );
  return selectNearbyGooglePlaces(insideRadiusPlaces, expandedRadiusPlaces, origin);
}
