import { useLanguage } from "@/i18n/LanguageContext";
import { cn } from "@/lib/utils";

interface StatusBadgeProps {
  status: "active" | "later" | "closed";
}

const StatusBadge = ({ status }: StatusBadgeProps) => {
  const { t } = useLanguage();

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full",
        status === "active" && "bg-active text-active-foreground",
        status === "later" && "bg-later text-later-foreground",
        status === "closed" && "bg-secondary text-muted-foreground"
      )}
    >
      {status === "active" && (
        <span className="w-1.5 h-1.5 rounded-full bg-active-foreground animate-pulse-glow" />
      )}
      {t(`status.${status}`)}
    </span>
  );
};

export default StatusBadge;
