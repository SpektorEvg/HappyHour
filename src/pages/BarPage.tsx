import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  Clock,
  Flag,
  Heart,
  MapPin,
  Navigation,
  Phone,
  Share2,
  Star,
} from "lucide-react";
import { getBarById, getBarStatus, isActiveNow, isTodayDeal } from "@/data/bars";
import StatusBadge from "@/components/StatusBadge";
import { useLanguage } from "@/i18n/LanguageContext";
import { useToast } from "@/hooks/use-toast";

const SAVED_BARS_KEY = "afterwork_saved_bars";

function readSavedBarIds(): string[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(SAVED_BARS_KEY) || "[]");
    return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === "string") : [];
  } catch (error) {
    console.error("Could not read saved places from this device.", error);
    return [];
  }
}

const BarPage = () => {
  const { barId } = useParams<{ barId: string }>();
  const bar = getBarById(barId || "");
  const { t } = useLanguage();
  const { toast } = useToast();
  const [savedBarIds, setSavedBarIds] = useState<string[]>(readSavedBarIds);
  const [showTodayOnly, setShowTodayOnly] = useState(false);

  useEffect(() => {
    setSavedBarIds(readSavedBarIds());
    setShowTodayOnly(false);
  }, [barId]);

  if (!bar) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-heading font-bold text-foreground mb-2">{t("bar.notFound")}</h1>
          <Link to="/" className="text-primary hover:underline text-sm">{t("bar.backHome")}</Link>
        </div>
      </div>
    );
  }

  const status = getBarStatus(bar);
  const isSaved = savedBarIds.includes(bar.id);
  const displayedDeals = showTodayOnly
    ? bar.happyHours.filter(isTodayDeal)
    : bar.happyHours;

  const toggleSaved = () => {
    const next = isSaved
      ? savedBarIds.filter((id) => id !== bar.id)
      : [...savedBarIds, bar.id];

    try {
      localStorage.setItem(SAVED_BARS_KEY, JSON.stringify(next));
      setSavedBarIds(next);
      toast({ title: t(isSaved ? "bar.removedFromSaved" : "bar.savedToSaved") });
    } catch (error) {
      console.error("Could not save this place on this device.", error);
      toast({ title: t("bar.saveFailed"), variant: "destructive" });
    }
  };

  const sharePlace = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: bar.name,
          text: bar.description,
          url: window.location.href,
        });
        return;
      }

      await navigator.clipboard.writeText(window.location.href);
      toast({ title: t("bar.linkCopied") });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      console.error("Could not share this place.", error);
      toast({ title: t("bar.shareFailed"), variant: "destructive" });
    }
  };

  const mapsSearchUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(bar.address)}`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${bar.coordinates.lat},${bar.coordinates.lng}`;
  const phoneUrl = `tel:${bar.phone.replace(/[^\d+]/g, "")}`;

  return (
    <div className="bar-page min-h-screen">
      <section className="bar-hero" aria-label={bar.name}>
        <img src={bar.image} alt={bar.name} className="bar-hero-image" />
        <div className="bar-hero-shade" />

        <div className="bar-hero-tools">
          <button
            type="button"
            className={`bar-hero-action${isSaved ? " is-saved" : ""}`}
            onClick={toggleSaved}
            aria-label={t(isSaved ? "bar.removeSaved" : "bar.savePlace")}
            aria-pressed={isSaved}
            title={t(isSaved ? "bar.removeSaved" : "bar.savePlace")}
          >
            <Heart size={19} fill={isSaved ? "currentColor" : "none"} />
          </button>
          <button
            type="button"
            className="bar-hero-action"
            onClick={sharePlace}
            aria-label={t("bar.share")}
            title={t("bar.share")}
          >
            <Share2 size={18} />
          </button>
        </div>

        <div className="bar-hero-content">
          <Link to={`/district/${bar.district}`} className="bar-back-link">
            <ArrowLeft size={15} />
            {t("bar.backToDistrict")}
          </Link>
          <div className="bar-heading">
            <div className="bar-title-rating">
              <h1>{bar.name}</h1>
              <span className="bar-rating" aria-label={`${t("bar.rating")}: ${bar.rating.toFixed(1)}`}>
                <Star size={15} fill="currentColor" />
                {bar.rating.toFixed(1)}
              </span>
            </div>
            <StatusBadge status={status} />
          </div>
        </div>
      </section>

      <main className="bar-container">
        <div className="bar-detail-grid">
          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bar-info-panel"
            aria-label={bar.name}
          >
            <p className="bar-description">{bar.description}</p>

            <div className="bar-contact-list">
              <a href={mapsSearchUrl} target="_blank" rel="noopener noreferrer" className="bar-contact-link">
                <MapPin size={18} className="bar-contact-icon" />
                <span>{bar.address}</span>
                <Navigation size={14} className="bar-contact-arrow" />
              </a>
              <a href={phoneUrl} className="bar-contact-link">
                <Phone size={18} className="bar-contact-icon" />
                <span dir="ltr">{bar.phone}</span>
              </a>
            </div>

            <div className="bar-tag-list">
              {bar.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </motion.section>

          <motion.section
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="bar-schedule-section"
            aria-labelledby="bar-schedule-title"
          >
            <div className="bar-schedule-header">
              <div>
                <span className="bar-section-kicker">{t("bar.dealsKicker")}</span>
                <h2 id="bar-schedule-title">
                  <Clock size={19} />
                  {t("bar.happyHourSchedule")}
                </h2>
              </div>
              <div className="bar-schedule-filters" role="group" aria-label={t("bar.scheduleFilters")}>
                <button
                  type="button"
                  aria-pressed={!showTodayOnly}
                  className={!showTodayOnly ? "active" : ""}
                  onClick={() => setShowTodayOnly(false)}
                >
                  {t("bar.allDays")}
                </button>
                <button
                  type="button"
                  aria-pressed={showTodayOnly}
                  className={showTodayOnly ? "active" : ""}
                  onClick={() => setShowTodayOnly(true)}
                >
                  {t("filter.today")}
                </button>
              </div>
            </div>

            {displayedDeals.length ? (
              <div className="bar-schedule">
                {displayedDeals.map((deal) => {
                  const active = isActiveNow(deal);
                  const isToday = isTodayDeal(deal);
                  return (
                    <article
                      key={`${deal.day}-${deal.startTime}-${deal.description}`}
                      className={`bar-schedule-row${active ? " is-active" : ""}${isToday ? " is-today" : ""}`}
                    >
                      <span className="bar-schedule-day">{t(`day.${deal.day}`)}</span>
                      <span className="bar-schedule-time">{deal.startTime}–{deal.endTime}</span>
                      <span className="bar-schedule-deal">{deal.description}</span>
                      {active && <span className="bar-schedule-live">{t("bar.live")}</span>}
                    </article>
                  );
                })}
              </div>
            ) : (
              <p className="bar-no-deals" role="status">{t("bar.noDealsToday")}</p>
            )}
          </motion.section>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16 }}
            className="bar-actions"
          >
            <a href={directionsUrl} target="_blank" rel="noopener noreferrer" className="bar-primary-action">
              <Navigation size={17} />
              {t("bar.navigate")}
            </a>
            <a href={phoneUrl} className="bar-secondary-action">
              <Phone size={17} />
              {t("bar.call")}
            </a>
            <a
              href={`mailto:hello@afterwork.co.il?subject=${encodeURIComponent(`דיווח על מידע שגוי - ${bar.name}`)}&body=${encodeURIComponent(`שם המקום: ${bar.name}\nכתובת: ${bar.address}\n\nמה צריך לעדכן:\n`)}`}
              className="bar-report-action"
            >
              <Flag size={15} />
              {t("bar.reportOutdated")}
            </a>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default BarPage;
