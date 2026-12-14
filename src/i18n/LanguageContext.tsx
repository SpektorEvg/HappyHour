import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import translations, { Lang, langMeta } from "./translations";

export type Theme = "light" | "dark";

interface LanguageContextType {
  lang: Lang;
  setLang: (lang: Lang) => void;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  t: (key: string) => string;
  dir: "rtl" | "ltr";
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem("aw_lang") as Lang;
    return saved && translations[saved] ? saved : "he";
  });
  const [theme, setThemeState] = useState<Theme>(() =>
    localStorage.getItem("aw_theme") === "light" ? "light" : "dark",
  );

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("aw_lang", l);
  };

  const setTheme = (nextTheme: Theme) => {
    setThemeState(nextTheme);
    localStorage.setItem("aw_theme", nextTheme);
  };

  const dir = langMeta[lang].dir;

  useEffect(() => {
    document.documentElement.setAttribute("dir", dir);
    document.documentElement.setAttribute("lang", lang);
  }, [lang, dir]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  const t = (key: string): string => {
    return translations[lang]?.[key] || translations["en"]?.[key] || key;
  };

  return (
    <LanguageContext.Provider value={{ lang, setLang, theme, setTheme, t, dir }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
};
