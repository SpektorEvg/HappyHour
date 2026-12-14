import { useParams, Link } from "react-router-dom";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { getBarsByDistrict, getBarStatus, districts } from "@/data/bars";
import BarCard from "@/components/BarCard";
import FilterBar, { FilterType } from "@/components/FilterBar";
import { useLanguage } from "@/i18n/LanguageContext";

const District = () => {
  const { districtId } = useParams<{ districtId: string }>();
  const [filter, setFilter] = useState<FilterType>("all");
  const { t } = useLanguage();

  const district = districts.find((d) => d.id === districtId);
  const bars = useMemo(() => getBarsByDistrict(districtId || ""), [districtId]);

  const filtered = useMemo(() => {
    if (filter === "all") return bars;
    if (filter === "active")
      return bars.filter((b) => getBarStatus(b) === "active");
    if (filter === "today")
      return bars.filter((b) => getBarStatus(b) !== "closed");
    if (filter === "drinks")
      return bars.filter((b) =>
        b.tags.some((t) => /beer|cocktail|wine|whiskey/i.test(t)),
      );
    if (filter === "food")
      return bars.filter((b) =>
        b.tags.some((t) => /food|tapas|gastropub|seafood/i.test(t)),
      );
    return bars;
  }, [bars, filter]);

  if (!district) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-heading font-bold text-foreground mb-2">
            {t("notFound.title")}
          </h1>
          <Link to="/" className="text-primary hover:underline text-sm">
            {t("bar.backHome")}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="district-page min-h-screen flex flex-col items-center pt-16 bg-background text-white">
      <div className="container pt-8 pb-4 flex flex-col items-center text-center">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-accent transition-colors mb-4"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          {t("district.back")}
        </Link>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="font-heading text-4xl md:text-5xl font-extrabold text-white leading-tight">
            {t(`district.${district.id}`)}
          </h1>
          <p className="text-muted mt-3 max-w-3xl mx-auto text-lg leading-relaxed">
            {t(`district.${district.id}.desc`)} · {bars.length}{" "}
            {bars.length === 1 ? t("districts.venue") : t("districts.venues")}
          </p>
        </motion.div>
      </div>

      <FilterBar active={filter} onChange={setFilter} />

      <div className="container py-6">
        {filtered.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">{t("district.noResults")}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 mx-auto max-w-7xl">
            {filtered.map((bar, i) => (
              <BarCard key={bar.id} bar={bar} index={i} />
            ))}
          </div>
        )}
      </div>

      <div className="container pb-10 flex justify-center">
        <div className="rounded-xl bg-card border border-border overflow-hidden h-64 flex items-center justify-center max-w-4xl w-full">
          <p className="text-muted-foreground text-sm">
            {t("district.mapSoon")}
          </p>
        </div>
      </div>
    </div>
  );
};

export default District;
