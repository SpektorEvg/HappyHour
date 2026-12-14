import { describe, expect, it, vi, afterEach } from "vitest";
import bars, {
  districts,
  getActiveDeal,
  getBarById,
  getBarStatus,
  getBarsByDistrict,
  isActiveNow,
  isTodayDeal,
} from "@/data/bars";
import {
  computeVerificationStatus,
  getAdminBarsData,
  getAdminStats,
  mockReports,
} from "@/data/admin";
import { distanceInKm, getBarsWithinRadius, getNearbyBars, MIN_NEARBY_BAR_COUNT } from "@/lib/proximity";
import {
  isDrinkPlace,
  isFoodPlace,
  selectNearbyGooglePlaces,
  type NearbyGooglePlace,
} from "@/lib/googlePlaces";
import {
  DEFAULT_MAP_RADIUS_KM,
  isMapRadiusKm,
  MAP_RADIUS_OPTIONS,
} from "@/lib/mapPreferences";
import translations, { langMeta, type Lang } from "@/i18n/translations";
import { cities, getCityById } from "@/data/cities";

afterEach(() => vi.useRealTimers());

describe("bar data", () => {
  it("contains bars and districts", () => {
    expect(bars.length).toBeGreaterThan(0);
    expect(districts.length).toBe(3);
  });

  it("finds bars by id", () => {
    expect(getBarById("libira")?.name).toBe("Libira");
    expect(getBarById("missing")).toBeUndefined();
  });

  it("filters bars by district", () => {
    const downtown = getBarsByDistrict("downtown");
    expect(downtown.length).toBe(5);
    expect(downtown.every((bar) => bar.district === "downtown")).toBe(true);
  });

  it("detects today's deal", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T12:00:00"));
    expect(isTodayDeal({ day: "Tuesday", startTime: "10:00", endTime: "14:00", description: "Deal" })).toBe(true);
  });

  it("detects an active deal", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T12:30:00"));
    expect(isActiveNow({ day: "Tuesday", startTime: "12:00", endTime: "13:00", description: "Deal" })).toBe(true);
  });

  it("returns a useful bar status and active deal", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-24T12:30:00"));
    const bar = getBarById("libira")!;
    expect(["active", "later", "closed"]).toContain(getBarStatus(bar));
    expect(getActiveDeal(bar)?.description).toBeTypeOf("string");
  });

  it("assigns every venue to a known city without inventing city listings", () => {
    const cityIds = new Set(cities.map((city) => city.id));

    expect(cityIds.size).toBe(cities.length);
    expect(bars.every((bar) => cityIds.has(bar.cityId))).toBe(true);
    expect(bars.every((bar) => bar.cityId === "haifa")).toBe(true);
    expect(cities.some((city) => !bars.some((bar) => bar.cityId === city.id))).toBe(true);
    expect(getCityById("missing")).toBeUndefined();
  });
});

describe("nearby places", () => {
  it("recognizes relevant drink and food venue types", () => {
    expect(isDrinkPlace({ types: ["cocktail_bar"] })).toBe(true);
    expect(isDrinkPlace({ types: ["sports_bar"] })).toBe(true);
    expect(isFoodPlace({ types: ["coffee_shop"] })).toBe(true);
    expect(isFoodPlace({ types: ["bar_and_grill"] })).toBe(true);
    expect(isDrinkPlace({ types: ["event_venue"] })).toBe(false);
    expect(isFoodPlace({ types: ["event_venue"] })).toBe(false);
  });

  it("uses a 1.5 km map default and rejects unsupported radius preferences", () => {
    expect(DEFAULT_MAP_RADIUS_KM).toBe(1.5);
    expect(MAP_RADIUS_OPTIONS).toContain(DEFAULT_MAP_RADIUS_KM);
    expect(isMapRadiusKm(3)).toBe(true);
    expect(isMapRadiusKm(0)).toBe(false);
    expect(isMapRadiusKm(1.25)).toBe(false);
  });

  it("measures distance and applies the selected radius boundary", () => {
    const origin = { latitude: 32.8191, longitude: 34.9983 };
    const distanceToSecondVenue = distanceInKm(origin, bars[1].coordinates);

    expect(distanceInKm(origin, { lat: 32.8191, lng: 34.9983 })).toBe(0);
    expect(getBarsWithinRadius(bars.slice(0, 2), origin, distanceToSecondVenue).map((bar) => bar.id))
      .toEqual(["libira", bars[1].id]);
    expect(
      getBarsWithinRadius(bars.slice(0, 2), origin, distanceToSecondVenue - 0.001).map((bar) => bar.id),
    ).toEqual(["libira"]);
  });

  it("keeps all in-radius venues and fills to five with the nearest others", () => {
    const origin = {
      latitude: bars[0].coordinates.lat,
      longitude: bars[0].coordinates.lng,
    };
    const nearest = getNearbyBars(bars, origin, 0);

    expect(MIN_NEARBY_BAR_COUNT).toBe(5);
    expect(nearest).toHaveLength(5);
    expect(nearest[0].id).toBe(bars[0].id);
    expect(
      getNearbyBars(bars, origin, 100).map((bar) => bar.id),
    ).toEqual(
      [...bars]
        .sort(
          (first, second) =>
            distanceInKm(origin, first.coordinates) - distanceInKm(origin, second.coordinates),
        )
        .map((bar) => bar.id),
    );
  });

  it("uses Google results inside the radius and fills the remainder with the nearest results", () => {
    const origin = { latitude: 32, longitude: 34 };
    const place = (id: string, lat: number): NearbyGooglePlace => ({
      id,
      name: id,
      address: "",
      coordinates: { lat, lng: 34 },
      types: ["bar"],
    });
    const inside = [place("inside-1", 32.001), place("inside-2", 32.002)];
    const expanded = [
      ...inside,
      place("outside-1", 32.003),
      place("outside-2", 32.004),
      place("outside-3", 32.005),
      place("outside-4", 32.006),
    ];

    const result = selectNearbyGooglePlaces(inside, expanded, origin);

    expect(result.insideRadiusCount).toBe(2);
    expect(result.places.map(({ id }) => id)).toEqual([
      "inside-1",
      "inside-2",
      "outside-1",
      "outside-2",
      "outside-3",
    ]);
  });

  it("keeps all Google results inside the radius when there are at least five", () => {
    const origin = { latitude: 32, longitude: 34 };
    const inside: NearbyGooglePlace[] = Array.from({ length: 6 }, (_, index) => ({
      id: `place-${index}`,
      name: `Place ${index}`,
      address: "",
      coordinates: { lat: 32 + index / 1000, lng: 34 },
      types: ["restaurant"],
    }));

    const result = selectNearbyGooglePlaces(inside, [], origin);

    expect(result.insideRadiusCount).toBe(6);
    expect(result.places).toHaveLength(6);
  });
});

describe("locale copy", () => {
  it("includes navigation, appearance, and homepage labels for every supported language", () => {
    const barPageKeys = [
      "bar.call",
      "bar.share",
      "bar.savePlace",
      "bar.removeSaved",
      "bar.savedToSaved",
      "bar.removedFromSaved",
      "bar.saveFailed",
      "bar.linkCopied",
      "bar.shareFailed",
      "bar.rating",
      "bar.dealsKicker",
      "bar.scheduleFilters",
      "bar.allDays",
      "bar.noDealsToday",
    ];
    const businessFormKeys = [
      "biz.form.title",
      "biz.form.description",
      "biz.form.businessName",
      "biz.form.contactName",
      "biz.form.email",
      "biz.form.phone",
      "biz.form.details",
      "biz.form.chooseCity",
      "biz.form.firebaseNotice",
      "biz.form.saveError",
      "biz.form.submittedTitle",
      "biz.form.submittedDescription",
      "biz.form.submit",
    ];
    const googlePlacesKeys = [
      "home.cityMapAria",
      "home.googlePlacesCityTitle",
      "home.nearbyGooglePlacesTitle",
      "home.nearbyGooglePlacesSubtitle",
      "home.googlePlacesLoading",
      "home.googlePlacesErrorTitle",
      "home.googlePlacesError",
      "home.retry",
      "home.nearbyListing",
      "home.addressUnavailable",
      "home.noDealInfo",
      "home.openGoogleMaps",
      "home.noVerifiedDealsTitle",
      "home.noVerifiedDealsHelp",
      "home.googlePlacesDisclaimer",
      "home.mapPlaceAction",
      "home.sampleVenueCount",
    ];
    for (const lang of Object.keys(langMeta) as Lang[]) {
      expect(translations[lang]["nav.places"]).toBeTruthy();
      expect(translations[lang]["theme.switchToLight"]).toBeTruthy();
      expect(translations[lang]["home.eventsSubmit"]).toBeTruthy();
      expect(translations[lang]["home.eventPrepare"]).toBeTruthy();
      expect(translations[lang]["home.sampleData"]).toBeTruthy();
      expect(translations[lang]["home.neighborhoodsCount"]).toBeTruthy();
      expect(translations[lang]["districts.label"]).toBeTruthy();
      expect(translations[lang]["home.mapSea"]).toBeTruthy();
      expect(translations[lang]["home.mapNorth"]).toBeTruthy();
      expect(translations[lang]["home.citiesTitle"]).toBeTruthy();
      expect(translations[lang]["home.discoverIsrael"]).toBeTruthy();
      expect(translations[lang]["home.placesSubtitle"]).toBeTruthy();
      expect(translations[lang]["home.citySelect"]).toBeTruthy();
      expect(translations[lang]["home.cityEmptyHelp"]).toContain("{city}");
      for (const key of businessFormKeys) {
        expect(translations[lang][key]).toBeTruthy();
      }
      for (const key of googlePlacesKeys) {
        expect(translations[lang][key]).toBeTruthy();
      }
      expect(translations[lang]["home.mapControls"]).toBeTruthy();
      expect(translations[lang]["home.mapZoomIn"]).toBeTruthy();
      expect(translations[lang]["home.mapZoomOut"]).toBeTruthy();
      expect(translations[lang]["home.mapReset"]).toBeTruthy();
      expect(translations[lang]["home.radiusLabel"]).toBeTruthy();
      expect(translations[lang]["home.mapLocateMe"]).toBeTruthy();
      expect(translations[lang]["home.mapRecenter"]).toBeTruthy();
      expect(translations[lang]["home.mapViewCity"]).toBeTruthy();
      expect(translations[lang]["home.mapTileError"]).toBeTruthy();
      expect(translations[lang]["home.googleMapsKeyMissing"]).toBeTruthy();
      expect(translations[lang]["home.googleMapsLoadError"]).toBeTruthy();
      expect(translations[lang]["home.googlePlacesError"]).toBeTruthy();
      expect(translations[lang]["home.googlePlacesDisclaimer"]).toContain("Google");
      expect(translations[lang]["home.noDealInfo"]).toBeTruthy();
      expect(translations[lang]["home.openGoogleMaps"]).toContain("Google Maps");
      expect(translations[lang]["home.noVerifiedDealsHelp"]).toBeTruthy();
      expect(translations[lang]["home.mapPlaceAction"]).toContain("Google Maps");
      expect(translations[lang]["home.mapLoading"]).toBeTruthy();
      expect(translations[lang]["home.mapNearestSummary"]).toContain("{inside}");
      expect(translations[lang]["home.outsideRadius"]).toBeTruthy();
      expect(translations[lang]["home.radiusStatus.save-error"]).toBeTruthy();
      for (const key of barPageKeys) {
        expect(translations[lang][key]).toBeTruthy();
      }
      expect(translations[lang]["biz.hero.eyebrow"]).toBeTruthy();
      expect(translations[lang]["biz.preview.title"]).toBeTruthy();
      expect(translations[lang]["biz.benefits.title"]).toBeTruthy();
      expect(translations[lang]["biz.pricing.eyebrow"]).toBeTruthy();
      expect(translations[lang]["biz.community.title"]).toBeTruthy();
    }
    expect(langMeta.am.dir).toBe("ltr");
    for (const city of cities) {
      for (const lang of Object.keys(langMeta) as Lang[]) {
        expect(city.name[lang]).toBeTruthy();
      }
    }
  });
});

describe("admin data", () => {
  it("computes verification status from age", () => {
    const now = new Date();
    expect(computeVerificationStatus(new Date(now.getTime() - 2 * 86400000))).toBe("verified");
    expect(computeVerificationStatus(new Date(now.getTime() - 20 * 86400000))).toBe("recent");
    expect(computeVerificationStatus(new Date(now.getTime() - 40 * 86400000))).toBe("needs-update");
  });

  it("builds one admin record per bar", () => {
    expect(getAdminBarsData().length).toBe(bars.length);
  });

  it("calculates aggregate admin stats", () => {
    const stats = getAdminStats();
    expect(stats.total).toBe(bars.length);
    expect(stats.openReports).toBe(mockReports.filter((report) => !report.resolved).length);
  });
});
