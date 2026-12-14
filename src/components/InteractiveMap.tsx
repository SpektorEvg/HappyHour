import { useEffect, useRef, useState } from "react";
import { LocateFixed, Map as MapIcon, Minus, Plus } from "lucide-react";
import { loadGoogleMapsLibrary } from "@/lib/googleMaps";
import type { NearbyGooglePlace } from "@/lib/googlePlaces";
import bars from "@/data/bars";
import { cities } from "@/data/cities";
import { useLanguage } from "@/i18n/LanguageContext";
import { distanceInKm, type Coordinates } from "@/lib/proximity";

type InteractiveMapProps = {
  nearbyLocation: Coordinates | null;
  searchCenter: Coordinates | null;
  radiusKm: number;
  nearbyPlaces: readonly NearbyGooglePlace[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  locationLoading: boolean;
  onLocate: () => void;
  onShowIsrael: () => void;
};

function getRadiusBounds(location: Coordinates, radiusKm: number): google.maps.LatLngBounds {
  const latitudeDelta = radiusKm / 111.32;
  const longitudeDelta =
    radiusKm / (111.32 * Math.cos((location.latitude * Math.PI) / 180));
  return new google.maps.LatLngBounds(
    {
      lat: location.latitude - latitudeDelta,
      lng: location.longitude - longitudeDelta,
    },
    {
      lat: location.latitude + latitudeDelta,
      lng: location.longitude + longitudeDelta,
    },
  );
}

function getNearbyBounds(
  location: Coordinates,
  radiusKm: number,
  nearbyPlaces: readonly NearbyGooglePlace[],
): google.maps.LatLngBounds {
  const bounds = getRadiusBounds(location, radiusKm);
  nearbyPlaces.forEach((place) => {
    bounds.extend(place.coordinates);
  });
  return bounds;
}

function createPopup(
  title: string,
  details: string,
  actionText: string,
  href: string,
  note?: string,
  external = false,
): HTMLDivElement {
  const popup = document.createElement("div");
  popup.className = "map-popup";

  const heading = document.createElement("strong");
  heading.textContent = title;
  popup.append(heading);

  const detail = document.createElement("span");
  detail.textContent = details;
  popup.append(detail);

  if (note) {
    const noteElement = document.createElement("span");
    noteElement.className = "map-popup-outside";
    noteElement.textContent = note;
    popup.append(noteElement);
  }

  const action = document.createElement("a");
  action.href = href;
  if (external) {
    action.target = "_blank";
    action.rel = "noopener noreferrer";
  }
  action.textContent = actionText;
  popup.append(action);

  return popup;
}

const israelBounds: google.maps.LatLngBoundsLiteral = {
  south: 29.35,
  west: 34.15,
  north: 33.35,
  east: 35.95,
};

const InteractiveMap = ({
  nearbyLocation,
  searchCenter,
  radiusKm,
  nearbyPlaces,
  selectedCityId,
  onSelectCity,
  locationLoading,
  onLocate,
  onShowIsrael,
}: InteractiveMapProps) => {
  const { t, lang } = useLanguage();
  const mapElementRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<google.maps.Map | null>(null);
  const selectCityRef = useRef(onSelectCity);
  const translateRef = useRef(t);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [loadError, setLoadError] = useState<"missing-key" | "load-error" | null>(null);
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY?.trim() ?? "";

  useEffect(() => {
    selectCityRef.current = onSelectCity;
    translateRef.current = t;
  }, [lang, onSelectCity, t]);

  useEffect(() => {
    if (!apiKey) {
      setLoadError("missing-key");
      return;
    }

    let cancelled = false;
    loadGoogleMapsLibrary(apiKey)
      .then(({ Map: GoogleMap }) => {
        if (cancelled || !mapElementRef.current) return;
        const instance = new GoogleMap(mapElementRef.current, {
          center: { lat: 31.5, lng: 34.9 },
          zoom: 7,
          mapTypeId: "roadmap",
          disableDefaultUI: true,
          keyboardShortcuts: true,
          gestureHandling: "greedy",
        });
        mapRef.current = instance;
        setMap(instance);
      })
      .catch((error: unknown) => {
        console.error("Could not load Google Maps.", error);
        if (!cancelled) setLoadError("load-error");
      });

    return () => {
      cancelled = true;
      mapRef.current = null;
    };
  }, [apiKey]);

  useEffect(() => {
    if (!map) return;

    if (searchCenter) {
      map.fitBounds(getNearbyBounds(searchCenter, radiusKm, nearbyPlaces), 36);
      return;
    }

    const selectedCity = cities.find((city) => city.id === selectedCityId);
    if (selectedCity) {
      map.setCenter({ lat: selectedCity.coordinates.lat, lng: selectedCity.coordinates.lng });
      map.setZoom(12);
      return;
    }

    map.fitBounds(israelBounds, 20);
  }, [map, nearbyLocation, nearbyPlaces, radiusKm, searchCenter, selectedCityId]);

  useEffect(() => {
    if (!map) return;

    const infoWindow = new google.maps.InfoWindow();
    const markers: google.maps.Marker[] = [];
    const circles: google.maps.Circle[] = [];
    const listeners: google.maps.MapsEventListener[] = [];
    const addMarker = (options: google.maps.MarkerOptions) => {
      const marker = new google.maps.Marker({ ...options, map });
      markers.push(marker);
      return marker;
    };
    const openPopup = (marker: google.maps.Marker, content: HTMLElement) => {
      listeners.push(
        marker.addListener("click", () => {
          infoWindow.setContent(content);
          infoWindow.open({ map, anchor: marker });
        }),
      );
    };

    if (searchCenter) {
      circles.push(new google.maps.Circle({
        map,
        center: { lat: searchCenter.latitude, lng: searchCenter.longitude },
        radius: radiusKm * 1000,
        strokeColor: "#d65b37",
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: "#e8754b",
        fillOpacity: 0.12,
        clickable: false,
      }));

      if (nearbyLocation) {
        addMarker({
          position: { lat: nearbyLocation.latitude, lng: nearbyLocation.longitude },
          title: translateRef.current("home.mapYourLocation"),
          zIndex: google.maps.Marker.MAX_ZINDEX + 1,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 8,
            fillColor: "#3577bf",
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 3,
          },
        });
      } else {
        const selectedCity = cities.find((city) => city.id === selectedCityId);
        if (selectedCity) {
          addMarker({
            position: { lat: selectedCity.coordinates.lat, lng: selectedCity.coordinates.lng },
            title: selectedCity.name[lang],
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 7,
              fillColor: "#617d6b",
              fillOpacity: 1,
              strokeColor: "#fff",
              strokeWeight: 2,
            },
          });
        }
      }

      nearbyPlaces.forEach((place) => {
        const distance = distanceInKm(searchCenter, place.coordinates);
        const outsideRadius = distance > radiusKm;
        const marker = addMarker({
          position: place.coordinates,
          title: place.name,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: outsideRadius ? "#537daf" : "#d65b37",
            fillOpacity: 1,
            strokeColor: "#fff",
            strokeWeight: 2,
          },
        });
        const detailText = [
          place.address,
          `${distance.toFixed(1)} ${translateRef.current("home.radiusUnit")}`,
        ].filter(Boolean).join(" · ");
        openPopup(
          marker,
          createPopup(
            place.name,
            detailText,
            translateRef.current("home.mapPlaceAction"),
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}&query_place_id=${encodeURIComponent(place.id)}`,
            outsideRadius ? translateRef.current("home.outsideRadius") : undefined,
            true,
          ),
        );
      });
    } else {
      cities.forEach((city) => {
        const cityBars = bars.filter((bar) => bar.cityId === city.id);
        const hasVenues = cityBars.length > 0;
        const marker = addMarker({
          position: { lat: city.coordinates.lat, lng: city.coordinates.lng },
          title: city.name[lang],
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: selectedCityId === city.id ? 9 : hasVenues ? 7 : 5,
            fillColor: selectedCityId === city.id ? "#a63c24" : hasVenues ? "#d65b37" : "#82958a",
            fillOpacity: 0.95,
            strokeColor: "#fff",
            strokeWeight: 2,
          },
        });
        const popup = document.createElement("div");
        popup.className = "map-popup";
        const heading = document.createElement("strong");
        heading.textContent = city.name[lang];
        popup.append(heading);

        const details = document.createElement("span");
        details.textContent = hasVenues
          ? translateRef.current("home.sampleVenueCount").replace("{count}", String(cityBars.length))
          : translateRef.current("home.cityComingSoon");
        popup.append(details);

        const chooseCity = document.createElement("button");
        chooseCity.type = "button";
        chooseCity.textContent = translateRef.current("home.mapViewCity");
        chooseCity.addEventListener("click", () => selectCityRef.current(city.id));
        popup.append(chooseCity);
        openPopup(marker, popup);
      });
    }

    return () => {
      listeners.forEach((listener) => listener.remove());
      markers.forEach((marker) => marker.setMap(null));
      circles.forEach((circle) => circle.setMap(null));
      infoWindow.close();
    };
  }, [lang, map, nearbyLocation, nearbyPlaces, radiusKm, searchCenter, selectedCityId]);

  const fitNearbyArea = () => {
    if (!mapRef.current) return;
    if (searchCenter) {
      mapRef.current.fitBounds(getNearbyBounds(searchCenter, radiusKm, nearbyPlaces), 36);
      return;
    }
    onLocate();
  };

  return (
    <div className="interactive-map-shell">
      <div
        ref={mapElementRef}
        className="interactive-map"
        role="application"
        aria-label={t(nearbyLocation
          ? "home.localMapAria"
          : selectedCityId !== "all"
            ? "home.cityMapAria"
            : "home.mapAria")}
      />
      {map && (
        <div className="map-controls" role="group" aria-label={t("home.mapControls")}>
          <button type="button" onClick={() => map.setZoom((map.getZoom() ?? 7) + 1)} aria-label={t("home.mapZoomIn")} title={t("home.mapZoomIn")}>
            <Plus size={17} />
          </button>
          <button type="button" onClick={() => map.setZoom((map.getZoom() ?? 7) - 1)} aria-label={t("home.mapZoomOut")} title={t("home.mapZoomOut")}>
            <Minus size={17} />
          </button>
          <button
            type="button"
            onClick={fitNearbyArea}
            disabled={locationLoading}
            aria-label={nearbyLocation ? t("home.mapRecenter") : t("home.mapLocateMe")}
            title={nearbyLocation ? t("home.mapRecenter") : t("home.mapLocateMe")}
          >
            <LocateFixed size={16} />
          </button>
          {searchCenter && (
            <button type="button" onClick={onShowIsrael} aria-label={t("home.mapShowIsrael")} title={t("home.mapShowIsrael")}>
              <MapIcon size={16} />
            </button>
          )}
        </div>
      )}
      {loadError && (
        <p className="map-tile-error" role="status">
          {t(loadError === "missing-key" ? "home.googleMapsKeyMissing" : "home.googleMapsLoadError")}
        </p>
      )}
    </div>
  );
};

export default InteractiveMap;
