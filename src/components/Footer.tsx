import { Link } from "react-router-dom";
import { ArrowUpLeft, MapPin } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";

const Footer = () => {
  const { t } = useLanguage();
  return (
    <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-brand">
        <Link className="brand" to="/" aria-label={`AfterWork Israel, ${t("nav.home")}`}>
          <span className="brand-mark"><MapPin size={18} /></span>
          <span className="brand-word">AFTER<span>WORK</span><small>ISRAEL</small></span>
        </Link>
        <p>{t("footer.description")}</p>
        <span className="footer-community">✳ {t("footer.community")}</span>
      </div>
      <div className="footer-column">
        <h2>{t("footer.districts")}</h2>
        <a href="/#places">{t("nav.places")}</a>
        <a href="/#neighborhoods">{t("nav.neighborhoods")}</a>
        <a href="/#events">{t("nav.events")}</a>
      </div>
      <div className="footer-column">
        <h2>{t("footer.company")}</h2>
        <Link to="/community">{t("nav.community")}</Link>
        <Link to="/for-business">{t("nav.forBusiness")}</Link>
        <a href="/#events">{t("home.eventsSubmit")}</a>
        <a href="mailto:hello@afterwork.co.il">{t("home.contact")} <ArrowUpLeft size={13} /></a>
      </div>
    </div>
    <div className="footer-bottom">
      <span>© {new Date().getFullYear()} AfterWork Israel</span>
      <span>{t("footer.prototype")}</span>
      <span>{t("footer.cityLove")} <span className="footer-heart">♥</span></span>
    </div>
    </footer>
  );
};

export default Footer;
