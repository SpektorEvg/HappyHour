import { cn } from "@/lib/utils";
import { useLanguage } from "@/i18n/LanguageContext";

export type FilterType = "all" | "active" | "today" | "drinks" | "food";

interface FilterBarProps {
  active: FilterType;
  onChange: (f: FilterType) => void;
}

const FilterBar = ({ active, onChange }: FilterBarProps) => {
  const { t } = useLanguage();

  const filters: { id: FilterType; label: string }[] = [
    { id: "all", label: t("filter.all") },
    { id: "active", label: t("filter.active") },
    { id: "today", label: t("filter.today") },
    { id: "drinks", label: t("filter.drinks") },
    { id: "food", label: t("filter.food") },
  ];

  return (
    <div className="sticky top-16 z-40 glass glass-border py-3">
      <div className="container">
        <div className="flex flex-wrap justify-center gap-3 overflow-x-auto no-scrollbar">
          {filters.map((f) => (
            <button
              key={f.id}
              onClick={() => onChange(f.id)}
              className={cn(
                "whitespace-nowrap text-sm font-medium px-4 py-2 rounded-full transition-all",
                active === f.id
                  ? "bg-accent text-accent-foreground shadow-[0_0_18px_rgba(255,106,0,0.28)]"
                  : "bg-white/10 text-white hover:bg-white/15",
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FilterBar;
