import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, TrendingUp, Eye, Star } from "lucide-react";
import { useLanguage } from "@/i18n/LanguageContext";
import { type FormEvent, useState } from "react";
import { firebaseConfigured } from "@/lib/firebaseConfig";
import { cities } from "@/data/cities";

const Business = () => {
  const { lang, t } = useLanguage();
  const [registrationOpen, setRegistrationOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState("");
  const [selectedTierName, setSelectedTierName] = useState("");
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false);
  const [registrationError, setRegistrationError] = useState("");
  const [registrationBusy, setRegistrationBusy] = useState(false);

  const benefits = [
    { icon: Eye, titleKey: "biz.benefit1.title", descKey: "biz.benefit1.desc" },
    { icon: TrendingUp, titleKey: "biz.benefit2.title", descKey: "biz.benefit2.desc" },
    { icon: Star, titleKey: "biz.benefit3.title", descKey: "biz.benefit3.desc" },
  ];

  const tiers = [
    {
      id: "standard",
      nameKey: "biz.tier.standard",
      priceKey: "biz.tier.standard.price",
      descKey: "biz.tier.standard.desc",
      ctaKey: "biz.tier.standard.cta",
      features: ["biz.feature.basicListing", "biz.feature.happyHourSchedule", "biz.feature.customerReviews", "biz.feature.getDirectionsLink"],
      highlighted: false,
    },
    {
      id: "featured",
      nameKey: "biz.tier.featured",
      priceKey: "biz.tier.featured.price",
      descKey: "biz.tier.featured.desc",
      ctaKey: "biz.tier.featured.cta",
      features: ["biz.feature.everythingStandard", "biz.feature.priorityPlacement", "biz.feature.featuredBadge", "biz.feature.analyticsDashboard", "biz.feature.pushNotification"],
      highlighted: true,
    },
    {
      id: "exclusive",
      nameKey: "biz.tier.exclusive",
      priceKey: "biz.tier.exclusive.price",
      descKey: "biz.tier.exclusive.desc",
      ctaKey: "biz.tier.exclusive.cta",
      features: ["biz.feature.everythingFeatured", "biz.feature.districtPartner", "biz.feature.bannerAds", "biz.feature.socialMedia", "biz.feature.accountManager", "biz.feature.customLanding"],
      highlighted: false,
    },
  ];

  const openRegistration = (tierId: string, tierName: string) => {
    setSelectedTier(tierId);
    setSelectedTierName(tierName);
    setRegistrationSubmitted(false);
    setRegistrationError("");
    setRegistrationOpen(true);
  };

  const handleRegistrationSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setRegistrationError("");
    const values = new FormData(event.currentTarget);
    const city = cities.find((item) => item.id === values.get("cityId"));
    if (!city) {
      setRegistrationError(t("biz.form.chooseCity"));
      return;
    }
    setRegistrationBusy(true);
    try {
      const [{ addDoc, collection, serverTimestamp }, { db }] = await Promise.all([
        import("firebase/firestore"),
        import("@/lib/firebase"),
      ]);
      if (!db) {
        setRegistrationError(t("biz.form.firebaseNotice"));
        return;
      }
      await addDoc(collection(db, "businessApplications"), {
        tier: selectedTier,
        tierName: selectedTierName,
        businessName: String(values.get("businessName") || "").trim(),
        contactName: String(values.get("contactName") || "").trim(),
        email: String(values.get("email") || "").trim(),
        phone: String(values.get("phone") || "").trim(),
        district: city.name[lang],
        cityId: city.id,
        details: String(values.get("details") || "").trim(),
        status: "pending",
        createdAt: serverTimestamp(),
      });
      setRegistrationSubmitted(true);
    } catch (submitError) {
      console.error("Business registration request could not be saved.", submitError);
      setRegistrationError(t("biz.form.saveError"));
    } finally {
      setRegistrationBusy(false);
    }
  };

  return (
    <main className="business-page">
      <div className="business-shell">
        <Link to="/" className="business-back">
          <ArrowLeft aria-hidden="true" />
          {t("biz.back")}
        </Link>

        <section className="business-hero">
          <motion.div
            className="business-hero-copy"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
          >
            <span className="business-eyebrow">{t("biz.hero.eyebrow")}</span>
            <h1>{t("biz.hero.title")}</h1>
            <p>{t("biz.hero.subtitle")}</p>
            <div className="business-hero-actions">
              <a className="business-primary-button" href="#business-plans">
                {t("biz.hero.plansCta")} <ArrowLeft aria-hidden="true" />
              </a>
              <Link className="business-secondary-button" to="/community">
                {t("biz.hero.communityCta")}
              </Link>
            </div>
          </motion.div>

          <motion.div
            className="business-preview"
            role="img"
            aria-label={t("biz.preview.aria")}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <div className="business-preview-glow" />
            <div className="business-preview-card">
              <div className="business-preview-topline">
                <span className="business-preview-mark"><TrendingUp aria-hidden="true" /></span>
                <span className="business-preview-status">{t("biz.preview.status")}</span>
              </div>
              <span className="business-preview-label">{t("biz.preview.label")}</span>
              <strong>{t("biz.preview.title")}</strong>
              <p>{t("biz.preview.description")}</p>
              <div className="business-preview-tags">
                <span><Eye aria-hidden="true" />{t("biz.benefit1.title")}</span>
                <span><Star aria-hidden="true" />{t("biz.benefit3.title")}</span>
              </div>
            </div>
            <span className="business-preview-orbit business-preview-orbit-one" />
            <span className="business-preview-orbit business-preview-orbit-two" />
          </motion.div>
        </section>

        <section className="business-benefits" aria-labelledby="business-benefits-title">
          <div className="business-section-heading">
            <span className="business-section-kicker">{t("biz.benefits.eyebrow")}</span>
            <h2 id="business-benefits-title">{t("biz.benefits.title")}</h2>
          </div>
          <div className="business-benefit-grid">
            {benefits.map((b, i) => (
              <motion.div
                key={b.titleKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
                className="business-benefit-card"
              >
                <div className="business-benefit-icon">
                  <b.icon aria-hidden="true" />
                </div>
                <h3>{t(b.titleKey)}</h3>
                <p>{t(b.descKey)}</p>
              </motion.div>
            ))}
          </div>
        </section>

        <section className="business-pricing" id="business-plans" aria-labelledby="business-pricing-title">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="business-section-heading"
          >
            <span className="business-section-kicker">{t("biz.pricing.eyebrow")}</span>
            <h2 id="business-pricing-title">{t("biz.pricing.title")}</h2>
            <p>{t("biz.pricing.subtitle")}</p>
          </motion.div>

          <div className="business-plan-grid">
            {tiers.map((tier, i) => (
              <motion.div
                key={tier.nameKey}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className={`business-plan-card${tier.highlighted ? " is-featured" : ""}`}
              >
                {tier.highlighted && (
                  <span className="business-plan-badge">{t("biz.mostPopular")}</span>
                )}
                <span className="business-plan-icon" aria-hidden="true">
                  {tier.id === "standard" ? <Eye /> : tier.id === "featured" ? <TrendingUp /> : <Star />}
                </span>
                <h3>{t(tier.nameKey)}</h3>
                <p className="business-plan-price">{t(tier.priceKey)}</p>
                <p className="business-plan-description">{t(tier.descKey)}</p>
                <ul>
                  {tier.features.map(f => (
                    <li key={f}>
                      <Check aria-hidden="true" />
                      <span>{t(f)}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={() => openRegistration(tier.id, t(tier.nameKey))}
                  className="business-plan-button"
                >
                  {t(tier.ctaKey)} <ArrowLeft aria-hidden="true" />
                </button>
              </motion.div>
            ))}
          </div>

        {registrationOpen && (
          <div className="event-form-panel max-w-4xl mx-auto mt-8" id="business-registration">
            <div className="event-form-heading">
              <div>
                <h3>{t("biz.form.title").replace("{tier}", selectedTierName)}</h3>
                <p>{t("biz.form.description")}</p>
              </div>
              <button
                type="button"
                className="form-close"
                onClick={() => setRegistrationOpen(false)}
                aria-label={t("home.close")}
              >
                ×
              </button>
            </div>
            {registrationSubmitted ? (
              <div className="email-ready" role="status">
                <Check size={19} />
                <div>
                  <strong>{t("biz.form.submittedTitle")}</strong>
                  <p>{t("biz.form.submittedDescription")}</p>
                </div>
              </div>
            ) : (
              <form className="event-form" onSubmit={handleRegistrationSubmit}>
                <label>{t("biz.form.businessName")}<input name="businessName" maxLength={100} required placeholder={t("biz.form.businessNamePlaceholder")} /></label>
                <label>{t("biz.form.contactName")}<input name="contactName" maxLength={100} required placeholder={t("biz.form.contactNamePlaceholder")} /></label>
                <label>{t("biz.form.email")}<input name="email" type="email" maxLength={254} required placeholder="name@business.co.il" /></label>
                <label>{t("biz.form.phone")}<input name="phone" type="tel" maxLength={30} required placeholder="050-000-0000" /></label>
                <label>{t("home.citySelect")}
                  <select name="cityId" required defaultValue="">
                    <option value="" disabled>{t("home.citySelect")}</option>
                    {cities.map((city) => <option value={city.id} key={city.id}>{city.name[lang]}</option>)}
                  </select>
                </label>
                <label className="event-details-field">{t("biz.form.details")}<textarea name="details" maxLength={1000} rows={3} placeholder={t("biz.form.detailsPlaceholder")} /></label>
                <p className="form-disclaimer">{t("biz.form.privacyNotice")}</p>
                {!firebaseConfigured && <p className="account-message error" role="alert">{t("biz.form.firebaseNotice")}</p>}
                {registrationError && <p className="account-message error" role="alert">{registrationError}</p>}
                <button className="event-submit-button form-submit" type="submit" disabled={registrationBusy}>
                  {registrationBusy ? t("biz.form.saving") : t("biz.form.submit")} <ArrowLeft size={16} />
                </button>
              </form>
            )}
          </div>
        )}
        </section>
      </div>

      <section className="community-business-cta business-community-callout">
        <div>
          <span className="community-kicker">{t("biz.community.eyebrow")}</span>
          <h2>{t("biz.community.title")}</h2>
          <p>{t("biz.community.description")}</p>
        </div>
        <Link to="/community" className="community-primary-button">
          {t("biz.community.cta")} <ArrowLeft size={17} aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
};

export default Business;
