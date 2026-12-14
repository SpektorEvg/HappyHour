import { Link } from "react-router-dom";
import { useLanguage } from "@/i18n/LanguageContext";

const NotFound = () => {
  const { t } = useLanguage();

  return (
    <div className="not-found-page min-h-screen flex items-center justify-center">
      <div className="not-found-card text-center">
        <h1 className="text-4xl font-heading font-bold text-foreground mb-4">404</h1>
        <p className="text-muted-foreground mb-6">{t("notFound.title")}</p>
        <Link to="/" className="text-primary hover:underline">{t("notFound.back")}</Link>
      </div>
    </div>
  );
};

export default NotFound;
