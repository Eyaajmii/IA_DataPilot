import { useTranslation } from "react-i18next";
import { Link, Outlet } from "react-router-dom";

import { useAuth } from "../../hooks/useAuth";
//import { LANGUAGES } from "../../i18n";

export default function PublicLayout() {
  const { t, i18n } = useTranslation();
  const { user } = useAuth();
  //const language = i18n.resolvedLanguage?.split("-")[0] ?? "fr";
  const apiBase = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

  return (
    <div className="site">
      <header className="site-header">
        <div className="container header-inner">
          <Link to="/" className="brand" aria-label="AI DataPilot — accueil">
            <span className="brand-mark">AD</span>
            <span className="brand-text">
              <strong>AI DataPilot</strong>
              <small>{t("app.tagline")}</small>
            </span>
          </Link>

          <nav className="site-nav" aria-label={t("nav.menu")}>
            <a href="/#features">{t("nav.features")}</a>
            <a href="/#how">{t("nav.how")}</a>
          </nav>

          <div className="header-actions">
            {/*<select
              className="lang-select"
              value={language}
              aria-label={t("nav.language")}
              onChange={(event) => {
                void i18n.changeLanguage(event.target.value);
              }}
            >
              {LANGUAGES.map((item) => (
                <option value={item.code} key={item.code}>
                  {item.label}
                </option>
              ))}
            </select>*/}

            {user ? (
              <Link to="/dashboard" className="btn btn-primary btn-sm">
                {t("nav.workspace")}
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost btn-sm">
                  {t("nav.login")}
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm">
                  {t("nav.register")}
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main>
        <Outlet />
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div className="footer-brand">
            <strong>AI DataPilot</strong>
            <p>{t("footer.tagline")}</p>
          </div>
          <div className="footer-links">
            <a href="/#features">{t("nav.features")}</a>
            <a href="/#how">{t("nav.how")}</a>
            <Link to={user ? "/dashboard" : "/login"}>
              {user ? t("nav.workspace") : t("nav.login")}
            </Link>
            <a href={`${apiBase}/docs`} target="_blank" rel="noreferrer">
              {t("footer.api")}
            </a>
          </div>
        </div>
        <div className="container footer-bottom">
          <span>© {new Date().getFullYear()} AI DataPilot</span>
          <span>{t("footer.rights")}</span>
        </div>
      </footer>
    </div>
  );
}
