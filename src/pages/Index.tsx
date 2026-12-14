import { FormEvent, lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowDownLeft,
  ArrowLeft,
  ArrowUpLeft,
  Bookmark,
  CalendarDays,
  Check,
  Clock3,
  Compass,
  MapPin,
  Navigation,
  Utensils,
  Wine,
} from "lucide-react";
import GooglePlaceCard from "@/components/GooglePlaceCard";
import bars, { getActiveDeal, getBarStatus } from "@/data/bars";
import { cities, getCityById } from "@/data/cities";
import { useAuth } from "@/i18n/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";
import {
  DEFAULT_MAP_RADIUS_KM,
  isMapRadiusKm,
  loadMapRadiusPreference,
  MAP_RADIUS_OPTIONS,
  saveMapRadiusPreference,
  type MapRadiusKm,
} from "@/lib/mapPreferences";
import type { Coordinates } from "@/lib/proximity";
import {
  isDrinkPlace,
  isFoodPlace,
  searchNearbyGooglePlaces,
  type NearbyGooglePlacesResult,
} from "@/lib/googlePlaces";

const InteractiveMap = lazy(() => import("@/components/InteractiveMap"));

type DealFilter = "all" | "today" | "drinks" | "food";

const tagNames: Record<string, string> = {
  "Craft Beer": "בירות בוטיק",
  Terrace: "מרפסת",
  "Live Music": "מוזיקה חיה",
  Cocktails: "קוקטיילים",
  Intimate: "אווירה אינטימית",
  "Date Night": "לדייט",
  Brewery: "מבשלת בירה",
  Gastropub: "גסטרופאב",
  Waterfront: "ליד הים",
  Rooftop: "גג",
  DJ: "די־ג׳יי",
  Views: "נוף",
  Whiskey: "וויסקי",
  Jazz: "ג׳אז",
  Classic: "קלאסי",
  Wine: "יין",
  Tapas: "טאפאס",
  Cozy: "אינטימי",
  Seafood: "דגים",
  Sunset: "שקיעה",
};

const filterOptions: { id: DealFilter; key: string; icon: typeof Compass }[] = [
  { id: "all", key: "filter.all", icon: Compass },
  { id: "today", key: "filter.today", icon: Clock3 },
  { id: "drinks", key: "filter.drinks", icon: Wine },
  { id: "food", key: "filter.food", icon: Utensils },
];

const experienceCards = [
  {
    icon: "🎤",
    category: "home.event1.category",
    title: "home.event1.title",
    text: "home.event1.text",
  },
  {
    icon: "🎸",
    category: "home.event2.category",
    title: "home.event2.title",
    text: "home.event2.text",
  },
  {
    icon: "🍸",
    category: "home.event3.category",
    title: "home.event3.title",
    text: "home.event3.text",
  },
];

const Index = () => {
  const { t, lang } = useLanguage();
  const { user, loading: authLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const search = searchParams.get("q")?.trim().toLocaleLowerCase() ?? "";
  const requestedCity = searchParams.get("city");
  const selectedCityId =
    requestedCity && getCityById(requestedCity) ? requestedCity : "all";
  const selectedCity = selectedCityId === "all" ? null : getCityById(selectedCityId) ?? null;
  const selectedCityHasListings =
    selectedCity !== null && bars.some((bar) => bar.cityId === selectedCity.id);
  const [filter, setFilter] = useState<DealFilter>("all");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedBars, setSavedBars] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem("afterwork_saved_bars") || "[]");
    } catch {
      return [];
    }
  });
  const [nearbyLocation, setNearbyLocation] = useState<Coordinates | null>(null);
  const [nearbyPlacesResult, setNearbyPlacesResult] = useState<NearbyGooglePlacesResult>({
    places: [],
    insideRadiusCount: 0,
  });
  const [placesSearchStatus, setPlacesSearchStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [placesSearchError, setPlacesSearchError] = useState<"missing-key" | "load-error" | null>(null);
  const [placesSearchAttempt, setPlacesSearchAttempt] = useState(0);
  const [mapRadiusKm, setMapRadiusKm] = useState<MapRadiusKm>(DEFAULT_MAP_RADIUS_KM);
  const [radiusPreferenceReady, setRadiusPreferenceReady] = useState(false);
  const [radiusPreferenceSaving, setRadiusPreferenceSaving] = useState(false);
  const [radiusPreferenceMessage, setRadiusPreferenceMessage] = useState<
    "load-error" | "save-error" | "account-saved" | "device-saved" | "saving" | null
  >(null);
  const [locationState, setLocationState] = useState<"idle" | "loading" | "error">("idle");
  const initialLocationRequested = useRef(false);
  const [eventFormOpen, setEventFormOpen] = useState(false);
  const [eventEmailLink, setEventEmailLink] = useState("");
  const searchCenter = useMemo(
    () => nearbyLocation ?? (selectedCity
      ? { latitude: selectedCity.coordinates.lat, longitude: selectedCity.coordinates.lng }
      : null),
    [nearbyLocation, selectedCity],
  );

  useEffect(() => {
    let active = true;
    setMapRadiusKm(DEFAULT_MAP_RADIUS_KM);
    setRadiusPreferenceReady(false);
    setRadiusPreferenceMessage(null);

    if (authLoading) return () => { active = false; };

    if (!user) {
      try {
        const savedRadius = localStorage.getItem("afterwork_map_radius_km");
        if (savedRadius !== null) {
          const parsedRadius = Number(savedRadius);
          if (isMapRadiusKm(parsedRadius)) setMapRadiusKm(parsedRadius);
        }
      } catch (error) {
        console.error("Could not load the saved map radius.", error);
        setRadiusPreferenceMessage("load-error");
      }
      setRadiusPreferenceReady(true);
      return () => { active = false; };
    }

    loadMapRadiusPreference(user.uid)
      .then((savedRadius) => {
        if (!active) return;
        if (savedRadius !== null) setMapRadiusKm(savedRadius);
        setRadiusPreferenceReady(true);
      })
      .catch((error: unknown) => {
        console.error("Could not load the account map radius.", error);
        if (active) {
          setRadiusPreferenceMessage("load-error");
          setRadiusPreferenceReady(true);
        }
      });

    return () => { active = false; };
  }, [authLoading, user]);

  const nearbyPlaces = nearbyPlacesResult.places;
  const nearbySummary = searchCenter
    ? t(nearbyPlaces.length > nearbyPlacesResult.insideRadiusCount ? "home.mapNearestSummary" : "home.mapRadiusSummary")
      .replace("{count}", String(nearbyPlaces.length))
      .replace("{inside}", String(nearbyPlacesResult.insideRadiusCount))
      .replace("{radius}", String(mapRadiusKm))
    : "";
  const visibleGooglePlaces = useMemo(() => {
    if (!searchCenter || placesSearchStatus !== "success") return [];
    return nearbyPlaces.filter((place) => {
      const matchesSearch = `${place.name} ${place.address}`.toLocaleLowerCase().includes(search);
      if (!matchesSearch || (showSavedOnly && !savedBars.includes(place.id))) return false;
      if (filter === "today") return false;
      if (filter === "drinks") return isDrinkPlace(place);
      if (filter === "food") return isFoodPlace(place);
      return true;
    });
  }, [filter, nearbyPlaces, placesSearchStatus, savedBars, search, searchCenter, showSavedOnly]);
  const visibleBars = useMemo(() => {
    const filtered = bars.filter((bar) => {
      const city = getCityById(bar.cityId);
      const matchesCity = selectedCityId === "all" || bar.cityId === selectedCityId;
      const matchesSearch = `${bar.name} ${bar.address} ${bar.description} ${bar.tags.join(" ")} ${t(`district.${bar.district}`)} ${city?.name[lang] ?? ""}`
        .toLocaleLowerCase()
        .includes(search);
      if (!matchesCity || !matchesSearch) return false;
      if (showSavedOnly && !savedBars.includes(bar.id)) return false;
      if (filter === "today") return getBarStatus(bar) !== "closed";
      if (filter === "drinks") return bar.tags.some((tag) => /beer|cocktail|wine|whiskey/i.test(tag));
      if (filter === "food") return bar.tags.some((tag) => /food|tapas|gastropub|seafood/i.test(tag));
      return true;
    });

    return filtered;
  }, [filter, lang, savedBars, search, selectedCityId, showSavedOnly, t]);

  useEffect(() => {
    if (!searchCenter) {
      setNearbyPlacesResult({ places: [], insideRadiusCount: 0 });
      setPlacesSearchStatus("idle");
      setPlacesSearchError(null);
      return;
    }
    if (!radiusPreferenceReady) {
      setPlacesSearchStatus("loading");
      return;
    }

    const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? "";
    if (!apiKey) {
      setPlacesSearchStatus("error");
      setPlacesSearchError("missing-key");
      return;
    }

    let active = true;
    setNearbyPlacesResult({ places: [], insideRadiusCount: 0 });
    setPlacesSearchStatus("loading");
    setPlacesSearchError(null);
    searchNearbyGooglePlaces(apiKey, searchCenter, mapRadiusKm, lang)
      .then((result) => {
        if (!active) return;
        setNearbyPlacesResult(result);
        setPlacesSearchStatus("success");
      })
      .catch((error: unknown) => {
        console.error("Could not search nearby Google Places.", error);
        if (!active) return;
        setPlacesSearchStatus("error");
        setPlacesSearchError("load-error");
      });

    return () => {
      active = false;
    };
  }, [lang, mapRadiusKm, placesSearchAttempt, radiusPreferenceReady, searchCenter]);

  const handleRadiusChange = async (radius: MapRadiusKm) => {
    setMapRadiusKm(radius);
    setRadiusPreferenceMessage(null);

    if (user) {
      setRadiusPreferenceSaving(true);
      setRadiusPreferenceMessage("saving");
      try {
        await saveMapRadiusPreference(user.uid, radius);
        setRadiusPreferenceMessage("account-saved");
      } catch (error) {
        console.error("Could not save the account map radius.", error);
        setRadiusPreferenceMessage("save-error");
      } finally {
        setRadiusPreferenceSaving(false);
      }
      return;
    }

    try {
      localStorage.setItem("afterwork_map_radius_km", String(radius));
      setRadiusPreferenceMessage("device-saved");
    } catch (error) {
      console.error("Could not save the map radius on this device.", error);
      setRadiusPreferenceMessage("save-error");
    }
  };

  const handleNearbyClick = (scrollToPlaces = false) => {
    handleCityChange("all", true);
    if (!navigator.geolocation) {
      setLocationState("error");
      return;
    }

    setLocationState("loading");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const origin = { latitude: coords.latitude, longitude: coords.longitude };
        setNearbyLocation(origin);
        setNearbyPlacesResult({ places: [], insideRadiusCount: 0 });
        setPlacesSearchStatus("loading");
        setLocationState("idle");
        if (scrollToPlaces) {
          document.getElementById("places")?.scrollIntoView({ behavior: "smooth" });
        }
      },
      () => setLocationState("error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  };

  const handleCityChange = (cityId: string, preserveNearby = false) => {
    const nextParams = new URLSearchParams(searchParams);
    if (cityId === "all") nextParams.delete("city");
    else nextParams.set("city", cityId);
    setSearchParams(nextParams, { replace: true });
    if (!preserveNearby) {
      setNearbyLocation(null);
    }
  };

  useEffect(() => {
    if (authLoading || !radiusPreferenceReady || initialLocationRequested.current) return;
    if (selectedCityId !== "all") {
      initialLocationRequested.current = true;
      return;
    }

    initialLocationRequested.current = true;
    handleNearbyClick();
  }, [authLoading, radiusPreferenceReady, selectedCityId]);

  const toggleSaved = (barId: string) => {
    setSavedBars((current) => {
      const next = current.includes(barId)
        ? current.filter((id) => id !== barId)
        : [...current, barId];
      localStorage.setItem("afterwork_saved_bars", JSON.stringify(next));
      return next;
    });
  };

  const handleEventSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const subject = `הצעה לאירוע ב-AfterWork Israel: ${values.get("title")}`;
    const body = [
      `שם האירוע: ${values.get("title")}`,
      `סוג האירוע: ${values.get("kind")}`,
      `מקום / עסק: ${values.get("venue")}`,
      `תאריך מוצע: ${values.get("date")}`,
      `איש קשר: ${values.get("contact")}`,
      "",
      String(values.get("details") || ""),
    ].join("\n");
    setEventEmailLink(
      `mailto:hello@afterwork.co.il?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
    );
  };

  const nearbyContent = searchCenter ? (
    placesSearchStatus === "loading" ? (
      <div className="empty-results" role="status">
        <span>📍</span>
        <h3>{t("home.googlePlacesLoading")}</h3>
      </div>
    ) : placesSearchStatus === "error" ? (
      <div className="empty-results" role="alert">
        <span>⚠️</span>
        <h3>{t("home.googlePlacesErrorTitle")}</h3>
        <p>{t(placesSearchError === "missing-key" ? "home.googleMapsKeyMissing" : "home.googlePlacesError")}</p>
        <button type="button" onClick={() => setPlacesSearchAttempt((attempt) => attempt + 1)}>
          {t("home.retry")}
        </button>
      </div>
    ) : visibleGooglePlaces.length ? (
      <div className="bar-grid">
        {visibleGooglePlaces.map((place, index) => (
          <GooglePlaceCard
            key={place.id}
            place={place}
            origin={searchCenter}
            radiusKm={mapRadiusKm}
            saved={savedBars.includes(place.id)}
            index={index}
            onToggleSaved={toggleSaved}
          />
        ))}
      </div>
    ) : (
      <div className="empty-results">
        <span>🧭</span>
        <h3>
          {filter === "today"
            ? t("home.noVerifiedDealsTitle")
            : showSavedOnly
              ? t("home.savedEmptyTitle")
              : search
                ? t("home.searchEmptyTitle")
                : t("home.radiusEmptyTitle")}
        </h3>
        <p>
          {filter === "today"
            ? t("home.noVerifiedDealsHelp")
            : showSavedOnly
              ? t("home.savedEmptyHelp")
              : search
                ? t("home.searchEmptyHelp")
                : t("home.radiusEmptyHelp").replace("{radius}", String(mapRadiusKm))}
        </p>
        <button type="button" onClick={() => { setFilter("all"); setShowSavedOnly(false); }}>
          {t("home.showAll")}
        </button>
      </div>
    )
  ) : null;

  const displayedPlacesCount = searchCenter ? visibleGooglePlaces.length : visibleBars.length;
  const scrollToSection = (sectionId: string, nextFilter?: DealFilter) => {
    if (nextFilter) setFilter(nextFilter);
    document.getElementById(sectionId)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <main className="home-page" id="main">
      <section className="hero-section" aria-labelledby="hero-title">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-dot" /> {t("hero.badge")}</div>
          <h1 id="hero-title">
            {t("hero.title1")} <span className="script-word">{t("hero.titleHighlight")}</span>
            <br />
            <span className="hero-title-last">{t("hero.title2")}</span>
          </h1>
          <p className="hero-description">{t(searchCenter ? "home.nearbyGooglePlacesSubtitle" : "hero.subtitle")}</p>
          <div className="hero-actions">
            <button className="nearby-button" onClick={() => handleNearbyClick()} disabled={locationState === "loading"}>
              <MapPin size={19} />
              {locationState === "loading" ? t("home.searchingNearby") : t("home.findNearby")}
              <ArrowLeft size={18} />
            </button>
            <a className="hero-secondary" href="#places">{t("home.discoverIsrael")} <ArrowDownLeft size={17} /></a>
          </div>
          {locationState === "error" && (
            <p className="location-error" role="status">
              {t("home.locationError")}
            </p>
          )}
          <div className="hero-note">
            {searchCenter ? (
              <>
                <span translate="no">Google Places</span>
                {placesSearchStatus === "success" && (
                  <>
                    <span>·</span>
                    <span>{nearbyPlaces.length} {t("districts.venues")}</span>
                  </>
                )}
              </>
            ) : (
              <>
                <span>{t("home.sampleData")}</span>
                <span>·</span>
                <span>{cities.length} {t("home.citiesCount")}</span>
                <span>·</span>
                <span>{bars.length} {t("districts.venues")}</span>
              </>
            )}
          </div>
        </div>

        <div className="hero-visual">
          <div className="visual-topline">
            <span><span className="live-dot" /> {nearbyLocation
              ? t("home.mapNearby")
              : selectedCity
                ? selectedCity.name[lang]
                : t("home.mapNow")}</span>
            <span>{t("home.mapTitle")}</span>
          </div>
          <div className="mini-map" role="region" aria-label={t(nearbyLocation
            ? "home.localMapAria"
            : selectedCity
              ? "home.cityMapAria"
              : "home.mapAria")}>
            <Suspense fallback={<div className="map-loading" role="status">{t("home.mapLoading")}</div>}>
              <InteractiveMap
                nearbyLocation={nearbyLocation}
                searchCenter={searchCenter}
                radiusKm={mapRadiusKm}
                nearbyPlaces={nearbyPlaces}
                selectedCityId={selectedCityId}
                onSelectCity={handleCityChange}
                locationLoading={locationState === "loading"}
                onLocate={() => handleNearbyClick()}
                onShowIsrael={() => handleCityChange("all")}
              />
            </Suspense>
          </div>
          <a className="map-card" href="#places">
            <span className="map-card-icon"><MapPin size={17} aria-hidden="true" /></span>
            <span>
              <strong>{nearbyLocation ? t("home.mapNearby") : selectedCity ? selectedCity.name[lang] : t("home.mapNationwide")}</strong>
              <small>{searchCenter
                ? placesSearchStatus === "success"
                  ? nearbySummary
                  : t(placesSearchStatus === "error" ? "home.googlePlacesErrorTitle" : "home.googlePlacesLoading")
                : selectedCity
                ? selectedCityHasListings
                  ? `${bars.filter((bar) => bar.cityId === selectedCity.id).length} ${t("districts.venues")}`
                  : t("home.cityComingSoon")
                : `${cities.length} ${t("home.citiesCount")} · ${bars.length} ${t("districts.venues")}`}</small>
            </span>
            <ArrowUpLeft size={17} aria-hidden="true" />
          </a>
          <div className="map-radius-control">
            <label htmlFor="map-radius">
              <span>{t("home.radiusLabel")}</span>
              <select
                id="map-radius"
                value={mapRadiusKm}
                disabled={!radiusPreferenceReady || radiusPreferenceSaving}
                onChange={(event) => {
                  const radius = Number(event.target.value);
                  if (isMapRadiusKm(radius)) void handleRadiusChange(radius);
                }}
              >
                {MAP_RADIUS_OPTIONS.map((radius) => (
                  <option value={radius} key={radius}>{radius} {t("home.radiusUnit")}</option>
                ))}
              </select>
            </label>
            <p role="status" aria-live="polite">
              {radiusPreferenceMessage
                ? t(`home.radiusStatus.${radiusPreferenceMessage}`)
                : searchCenter
                  ? placesSearchStatus === "success"
                    ? nearbySummary
                    : t(placesSearchStatus === "error" ? "home.googlePlacesErrorTitle" : "home.googlePlacesLoading")
                  : t("home.radiusHint")}
            </p>
          </div>
          <div className="map-caption"><Compass size={14} /> {searchCenter
            ? t("home.localMapCaption").replace("{radius}", String(mapRadiusKm))
            : t("home.mapCaption")}</div>
        </div>
        <span className="hero-orbit orbit-one" aria-hidden="true" />
        <span className="hero-orbit orbit-two" aria-hidden="true" />
      </section>

      <section className="trust-strip" aria-label={t("home.trustBenefits")}>
        <button type="button" onClick={() => scrollToSection("places", "today")}>
          <strong>₪</strong><span>{t("home.trustBudget")}</span>
        </button>
        <button type="button" onClick={() => scrollToSection("neighborhoods")}>
          <MapPin size={19} /><span>{t("home.trustDiscover")}</span>
        </button>
        <button type="button" onClick={() => scrollToSection("places", "today")}>
          <Clock3 size={19} /><span>{t("home.trustTime")}</span>
        </button>
        <button type="button" onClick={() => scrollToSection("events")}>
          <CalendarDays size={19} /><span>{t("home.trustEvents")}</span>
        </button>
      </section>

      <section className="discovery-section" id="places">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{t("home.placesKicker")}</span>
            <h2>{searchCenter
              ? nearbyLocation
                ? t("home.nearbyGooglePlacesTitle")
                : t("home.googlePlacesCityTitle").replace("{city}", selectedCity?.name[lang] ?? "")
              : t("home.placesTitle")}</h2>
            <p>{t(searchCenter ? "home.nearbyGooglePlacesSubtitle" : "home.placesSubtitle")}</p>
          </div>
          <div className="results-count">{displayedPlacesCount}<span>{t("districts.venues")}</span></div>
        </div>

        <div className="discovery-toolbar">
          <label className="city-select-label">
            <MapPin size={16} aria-hidden="true" />
            <span className="visually-hidden">{t("home.citySelect")}</span>
            <select value={selectedCityId} onChange={(event) => handleCityChange(event.target.value)}>
              <option value="all">{t("home.allCities")}</option>
              {cities.map((city) => <option value={city.id} key={city.id}>{city.name[lang]}</option>)}
            </select>
          </label>
          <div className="filter-list" role="group" aria-label={t("home.filterPlaces")}>
            {filterOptions.map(({ id, key, icon: Icon }) => (
              <button
                type="button"
                key={id}
                className={`filter-chip${filter === id ? " active" : ""}`}
                aria-pressed={filter === id}
                onClick={() => setFilter(id)}
              >
                <Icon size={15} />{t(key)}
              </button>
            ))}
            <button
              type="button"
              className={`filter-chip favorite-filter${showSavedOnly ? " active" : ""}`}
              aria-pressed={showSavedOnly}
              onClick={() => setShowSavedOnly((current) => !current)}
            >
              <Bookmark size={15} fill={showSavedOnly ? "currentColor" : "none"} />
              {t("home.saved")}{savedBars.length ? ` (${savedBars.length})` : ""}
            </button>
          </div>
          <button className="nearby-sort" onClick={() => handleNearbyClick(true)} disabled={locationState === "loading"}>
            <Navigation size={15} /> {t("home.nearMe")}
          </button>
        </div>

        {search && (
          <p className="search-summary" role="status">{t("home.searchResults")} “{search}”</p>
        )}
        {searchCenter ? nearbyContent : visibleBars.length ? (
          <div className="bar-grid">
            {visibleBars.map((bar, index) => {
              const deal = getActiveDeal(bar);
              const status = getBarStatus(bar);
              const isSaved = savedBars.includes(bar.id);
              return (
                <article
                  className="place-card"
                  id={`place-${bar.id}`}
                  key={bar.id}
                  style={{ animationDelay: `${index * 55}ms` }}
                >
                  <Link to={`/bar/${bar.id}`} className="place-image-link" aria-label={`${t("home.detailsFor")} ${bar.name}`}>
                    <img src={bar.image} alt="" className="place-image" loading="lazy" />
                    <span className="image-place-title">
                      <span className={`deal-status ${status}`}>
                        <span className="status-dot" />
                        {status === "active" ? t("status.active") : status === "later" ? t("status.later") : t("home.discover")}
                      </span>
                      <span className="image-place-copy">
                        <span className="image-place-district">{t(`district.${bar.district}`)}</span>
                        <strong>{bar.name}</strong>
                      </span>
                    </span>
                  </Link>
                  <button
                    className={`save-place${isSaved ? " saved" : ""}`}
                    type="button"
                    aria-label={`${isSaved ? t("home.unsave") : t("home.save")} ${bar.name}`}
                    aria-pressed={isSaved}
                    onClick={() => toggleSaved(bar.id)}
                  >
                    <Bookmark size={17} fill={isSaved ? "currentColor" : "none"} />
                  </button>
                  <div className="place-content">
                    <div className="place-info-row">
                      <p className="place-district"><MapPin size={14} /> {t(`district.${bar.district}`)}</p>
                      <span className="place-rating">★ {bar.rating.toFixed(1)}</span>
                    </div>
                    <div className="place-deal">
                      <span className="deal-icon">✳</span>
                      <span>{deal ? deal.description : t("home.discover")}</span>
                    </div>
                    <div className="place-meta">
                      <span><Clock3 size={13} />{deal ? `${deal.startTime}–${deal.endTime}` : t("home.checkHours")}</span>
                      {bar.tags.slice(0, 2).map((tag) => (
                        <span className="place-tag" key={tag}>{lang === "he" ? tagNames[tag] || tag : tag}</span>
                      ))}
                    </div>
                    <div className="place-actions">
                      <a href={`tel:${bar.phone}`}><Navigation size={14} /> {t("home.call")}</a>
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${bar.coordinates.lat},${bar.coordinates.lng}`}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`${t("bar.navigate")} ${bar.name}`}
                      >
                        {t("bar.navigate")} <ArrowUpLeft size={14} />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-results">
            <span>🧭</span>
            <h3>
              {selectedCity && !selectedCityHasListings && !showSavedOnly
                  ? t("home.cityEmptyTitle")
                  : showSavedOnly
                    ? t("home.savedEmptyTitle")
                    : t("home.searchEmptyTitle")}
            </h3>
            <p>
              {selectedCity && !selectedCityHasListings && !showSavedOnly
                  ? t("home.cityEmptyHelp").replace("{city}", selectedCity.name[lang])
                  : showSavedOnly
                    ? t("home.savedEmptyHelp")
                    : t("home.searchEmptyHelp")}
            </p>
            <button onClick={() => { handleCityChange("all"); setFilter("all"); setShowSavedOnly(false); }}>{t("home.showAll")}</button>
          </div>
        )}
        {searchCenter && placesSearchStatus === "success" && nearbyPlaces.length > 0 ? (
          <p className="google-places-attribution">
            <span translate="no">Google Maps</span> · {t("home.googlePlacesDisclaimer")}
          </p>
        ) : (
          <p className="data-disclaimer">{t("home.dataDisclaimer")}</p>
        )}
      </section>

      <section className="neighborhood-section" id="neighborhoods">
        <div className="section-heading">
          <div>
            <span className="section-kicker">{t("home.citiesCount")}</span>
            <h2>{t("home.citiesTitle")}</h2>
          </div>
          <span className="neighborhood-note"><MapPin size={15} /> {t("home.neighborhoodHint")}</span>
        </div>
        <div className="neighborhood-grid city-grid">
          {cities.map((city) => {
            const sampleVenueCount = bars.filter((bar) => bar.cityId === city.id).length;
            const hasLiveCityResults =
              selectedCity?.id === city.id && placesSearchStatus === "success";
            const cityVenueCount = hasLiveCityResults ? nearbyPlaces.length : sampleVenueCount;
            const citySummary = hasLiveCityResults
              ? `${cityVenueCount} ${t("districts.venues")}`
              : sampleVenueCount
                ? t("home.sampleVenueCount").replace("{count}", String(sampleVenueCount))
                : t("home.cityComingSoon");
            return (
              <button
                type="button"
                onClick={() => { handleCityChange(city.id); document.getElementById("places")?.scrollIntoView({ behavior: "smooth" }); }}
                className={`neighborhood-card city-card${city.id === selectedCityId ? " selected" : ""}`}
                key={city.id}
                aria-pressed={city.id === selectedCityId}
              >
                <span className="neighborhood-emoji"><MapPin size={19} aria-hidden="true" /></span>
                <span className="neighborhood-copy"><strong>{city.name[lang]}</strong><small>{citySummary}</small></span>
                <ArrowUpLeft size={18} />
              </button>
            );
          })}
        </div>
      </section>

      <section className="events-section" id="events">
        <div className="events-heading">
          <div>
            <span className="section-kicker">{t("home.eventsKicker")}</span>
            <h2>{t("home.eventsTitle")}</h2>
            <p>{t("home.eventsDescription")}</p>
          </div>
          <button className="event-submit-button" onClick={() => { setEventFormOpen((isOpen) => !isOpen); setEventEmailLink(""); }}>
            <CalendarDays size={17} /> {t("home.eventsSubmit")}
          </button>
        </div>
        <div className="experience-grid">
          {experienceCards.map((experience) => (
            <article className="experience-card" key={experience.title}>
              <span className="experience-icon">{experience.icon}</span>
              <span className="experience-category">{t(experience.category)}</span>
              <h3>{t(experience.title)}</h3>
              <p>{t(experience.text)}</p>
            </article>
          ))}
        </div>
        {eventFormOpen && (
          <div className="event-form-panel">
            <div className="event-form-heading">
              <div>
                <h3>{t("home.eventIdeaTitle")}</h3>
                <p>{t("home.eventIdeaDescription")}</p>
              </div>
              <button type="button" className="form-close" onClick={() => setEventFormOpen(false)} aria-label={t("home.close")}>×</button>
            </div>
            {eventEmailLink ? (
              <div className="email-ready" role="status">
                <Check size={19} />
                <div>
                  <strong>{t("home.emailReady")}</strong>
                  <p>{t("home.emailDisclaimer")}</p>
                  <a href={eventEmailLink}>{t("home.emailOpen")} <ArrowLeft size={15} /></a>
                </div>
              </div>
            ) : (
              <form className="event-form" onSubmit={handleEventSubmit}>
                <label>{t("home.eventName")}<input name="title" required placeholder={t("home.eventNamePlaceholder")} /></label>
                <label>{t("home.eventType")}
                  <select name="kind" defaultValue={t("home.eventTypeLecture")} required>
                    <option>{t("home.eventTypeLecture")}</option><option>{t("home.eventTypeMusic")}</option><option>{t("home.eventTypeWorkshop")}</option><option>{t("home.eventTypePopup")}</option><option>{t("home.eventTypeCommunity")}</option>
                  </select>
                </label>
                <label>{t("home.eventVenue")}<input name="venue" placeholder={t("home.eventVenuePlaceholder")} /></label>
                <label>{t("home.eventDate")}<input name="date" type="date" /></label>
                <label>{t("home.eventContact")}<input name="contact" required placeholder={t("home.eventContactPlaceholder")} /></label>
                <label className="event-details-field">{t("home.eventDetails")}<textarea name="details" rows={3} required placeholder={t("home.eventDetailsPlaceholder")} /></label>
                <p className="form-disclaimer">{t("home.eventFormDisclaimer")}</p>
                <button className="event-submit-button form-submit" type="submit">{t("home.eventPrepare")} <ArrowLeft size={16} /></button>
              </form>
            )}
          </div>
        )}
      </section>

      <section className="business-cta">
        <span className="business-cta-icon">↗</span>
        <div>
          <span className="section-kicker">{t("home.businessKicker")}</span>
          <h2>{t("home.businessTitle")}</h2>
          <p>{t("home.businessDescription")}</p>
        </div>
        <Link to="/for-business">{t("home.businessLink")} <ArrowLeft size={16} /></Link>
      </section>

      <a className="floating-contact" href="mailto:hello@afterwork.co.il" aria-label={t("home.contact")}>✉</a>
    </main>
  );
};

export default Index;
