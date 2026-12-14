import type { Bar } from "../data/bars";

export type Coordinates = { latitude: number; longitude: number };

export const MIN_NEARBY_BAR_COUNT = 5;

export function distanceInKm(
  origin: Coordinates,
  destination: { lat: number; lng: number },
): number {
  const radians = (degrees: number) => (degrees * Math.PI) / 180;
  const latitudeDelta = radians(destination.lat - origin.latitude);
  const longitudeDelta = radians(destination.lng - origin.longitude);
  const haversine =
    Math.sin(latitudeDelta / 2) ** 2 +
    Math.cos(radians(origin.latitude)) *
      Math.cos(radians(destination.lat)) *
      Math.sin(longitudeDelta / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export function getBarsWithinRadius(
  venues: readonly Bar[],
  origin: Coordinates,
  radiusKm: number,
): Bar[] {
  return venues.filter((venue) => distanceInKm(origin, venue.coordinates) <= radiusKm);
}

export function getNearbyBars(
  venues: readonly Bar[],
  origin: Coordinates,
  radiusKm: number,
): Bar[] {
  const ranked = venues
    .map((bar) => ({ bar, distance: distanceInKm(origin, bar.coordinates) }))
    .sort((first, second) => first.distance - second.distance);
  const inRadiusCount = ranked.filter(({ distance }) => distance <= radiusKm).length;
  const targetCount = Math.max(
    inRadiusCount,
    Math.min(MIN_NEARBY_BAR_COUNT, ranked.length),
  );

  return ranked.slice(0, targetCount).map(({ bar }) => bar);
}
