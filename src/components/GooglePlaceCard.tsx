import { Bookmark, MapPin, Navigation } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { distanceInKm, type Coordinates } from "@/lib/proximity";
import type { NearbyGooglePlace } from "@/lib/googlePlaces";

type GooglePlaceCardProps = {
  place: NearbyGooglePlace;
  origin: Coordinates;
  radiusKm: number;
  saved: boolean;
  index: number;
  onToggleSaved: (placeId: string) => void;
};

const GooglePlaceCard = ({
  place,
  origin,
  radiusKm,
  saved,
  index,
  onToggleSaved,
}: GooglePlaceCardProps) => {
  const { t } = useLanguage();
  const distance = distanceInKm(origin, place.coordinates);
  const outsideRadius = distance > radiusKm;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.name)}&query_place_id=${encodeURIComponent(place.id)}`;

  return (
    <article
      className="place-card google-place-card"
      style={{ animationDelay: `${index * 55}ms` }}
    >
      <a
        href={mapsUrl}
        className="place-image-link google-place-image"
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${t("home.openGoogleMaps")} ${place.name}`}
      >
        <MapPin className="google-place-pin" size={38} aria-hidden="true" />
        <span className="google-place-brand" translate="no">Google Maps</span>
        <span className="image-place-title">
          <span className="deal-status later">
            <span className="status-dot" />
            {t("home.nearbyListing")}
          </span>
          <span className="image-place-copy">
            <strong>{place.name}</strong>
          </span>
        </span>
      </a>
      <button
        className={`save-place${saved ? " saved" : ""}`}
        type="button"
        aria-label={`${saved ? t("home.unsave") : t("home.save")} ${place.name}`}
        aria-pressed={saved}
        onClick={() => onToggleSaved(place.id)}
      >
        <Bookmark size={17} fill={saved ? "currentColor" : "none"} />
      </button>
      <div className="place-content">
        <div className="place-info-row">
          <p className="place-district">
            <MapPin size={14} />
            {place.address || t("home.addressUnavailable")}
          </p>
          <span className={`place-distance${outsideRadius ? " beyond-radius" : ""}`}>
            <Navigation size={12} />
            {distance.toFixed(1)} {t("home.radiusUnit")}
            {outsideRadius && <span>{t("home.outsideRadius")}</span>}
          </span>
        </div>
        <div className="place-deal">
          <span className="deal-icon">✳</span>
          <span>{t("home.noDealInfo")}</span>
        </div>
        <div className="place-actions">
          <a href={mapsUrl} target="_blank" rel="noopener noreferrer">
            {t("home.openGoogleMaps")} <Navigation size={14} />
          </a>
        </div>
      </div>
    </article>
  );
};

export default GooglePlaceCard;
