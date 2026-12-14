import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowDown, MapPin, Menu, Moon, Search, Sun, X } from "lucide-react";
import { useAuth } from "@/i18n/AuthContext";
import { useLanguage } from "@/i18n/LanguageContext";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang, setLang, theme, setTheme, t } = useLanguage();

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = search.trim();
    navigate(query ? `/?q=${encodeURIComponent(query)}#places` : "/#places");
    setMenuOpen(false);
  };

  return (
    <header className="site-header">
      <nav className="site-nav" aria-label={t("nav.primary")}>
        <Link className="brand" to="/" aria-label={`AfterWork Israel, ${t("nav.home")}`}>
          <span className="brand-mark"><MapPin size={19} /></span>
          <span className="brand-word">AFTER<span>WORK</span><small>ISRAEL</small></span>
        </Link>

        <div id="primary-navigation" className={`desktop-nav${menuOpen ? " is-open" : ""}`}>
          <a href="/#places" onClick={() => setMenuOpen(false)}>{t("nav.places")}</a>
          <a href="/#neighborhoods" onClick={() => setMenuOpen(false)}>{t("nav.neighborhoods")}</a>
          <a href="/#events" onClick={() => setMenuOpen(false)}>{t("nav.events")}</a>
          <Link to="/for-business" onClick={() => setMenuOpen(false)}>{t("nav.forBusiness")}</Link>
          <Link to="/community" onClick={() => setMenuOpen(false)}>{t("nav.community")}</Link>
          <Link to="/account" onClick={() => setMenuOpen(false)}>
            {user ? t("nav.account") : t("nav.signIn")}
          </Link>
        </div>

        <form className="site-search" role="search" onSubmit={submitSearch}>
          <Search size={17} aria-hidden="true" />
          <input
            aria-label={t("nav.search")}
            placeholder={t("nav.searchPlaceholder")}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <button type="submit" aria-label={t("nav.search")}><ArrowDown size={16} /></button>
        </form>

        <div className="nav-preferences">
          <select
            className="language-select"
            value={lang}
            onChange={(event) => setLang(event.target.value as typeof lang)}
            aria-label={t("nav.language")}
          >
            <option value="he">עברית</option>
            <option value="en">English</option>
            <option value="ru">Русский</option>
            <option value="am">አማርኛ</option>
            <option value="ar">العربية</option>
          </select>
          <button
            className="theme-toggle"
            type="button"
            aria-label={t(theme === "dark" ? "theme.switchToLight" : "theme.switchToDark")}
            title={t(theme === "dark" ? "theme.switchToLight" : "theme.switchToDark")}
            aria-pressed={theme === "light"}
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          >
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>

        <button
          className="menu-toggle"
          type="button"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={t(menuOpen ? "nav.closeMenu" : "nav.openMenu")}
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
        >
          {menuOpen ? <X size={19} /> : <Menu size={19} />}
        </button>
      </nav>
    </header>
  );
};

export default Navbar;
