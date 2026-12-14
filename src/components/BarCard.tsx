import { Link } from "react-router-dom";
import { Clock, MapPin, Navigation } from "lucide-react";
import { motion } from "framer-motion";
import { Bar, getBarStatus, getActiveDeal } from "@/data/bars";
import StatusBadge from "./StatusBadge";
import { useLanguage } from "@/i18n/LanguageContext";

interface BarCardProps {
  bar: Bar;
  index: number;
}

const BarCard = ({ bar, index }: BarCardProps) => {
  const status = getBarStatus(bar);
  const deal = getActiveDeal(bar);
  const { t } = useLanguage();

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.08 }}
    >
      <Link
        to={`/bar/${bar.id}`}
        className="group block rounded-xl bg-card border border-border overflow-hidden transition-all duration-300 hover:border-primary/40 hover:glow-primary-sm"
      >
        {/* Image */}
        <div className="relative h-44 overflow-hidden">
          <img
            src={bar.image}
            alt={bar.name}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-card/90 to-transparent" />
          <div className="absolute top-3 left-3 rtl:left-auto rtl:right-3">
            <StatusBadge status={status} />
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-3">
          <div className="flex items-start justify-between">
            <h3 className="font-heading font-semibold text-lg text-foreground group-hover:text-primary transition-colors">
              {bar.name}
            </h3>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <span>★ {bar.rating}</span>
            </div>
          </div>

          {deal && (
            <div className="flex items-center gap-2 text-sm">
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
              <span className="text-muted-foreground">
                {deal.startTime}–{deal.endTime}
              </span>
              <span className="text-foreground font-medium truncate">{deal.description}</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <MapPin className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{bar.address}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {bar.tags.map(tag => (
              <span
                key={tag}
                className="text-xs px-2 py-0.5 rounded-full bg-secondary text-secondary-foreground"
              >
                {tag}
              </span>
            ))}
          </div>

          <button
            onClick={(e) => {
              e.preventDefault();
              window.open(
                `https://www.google.com/maps/dir/?api=1&destination=${bar.coordinates.lat},${bar.coordinates.lng}`,
                "_blank"
              );
            }}
            className="flex items-center gap-1.5 text-xs font-medium text-primary hover:underline mt-1"
          >
            <Navigation className="w-3 h-3" />
            {t("bar.getDirections")}
          </button>
        </div>
      </Link>
    </motion.div>
  );
};

export default BarCard;
