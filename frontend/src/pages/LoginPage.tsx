
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

//import LanguageSwitcher from "../components/layout/LanguageSwitcher";
import { useAuth } from "../hooks/useAuth";
import { extractError } from "../lib/errors";

interface LocationState {
  registered?: boolean;
  from?: string;
}

export default function LoginPage() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const state = (location.state ?? {}) as LocationState;

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    setForm((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }));
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const profile = await login(form.email.trim(), form.password);

      navigate(
        state.from ??
          (profile.role === "admin" ? "/admin/users" : "/dashboard"),
        { replace: true }
      );
    } catch (err) {
      setError(extractError(err, t("auth.loginError")));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="auth-aside-brand">
          <span className="brand-mark brand-mark-lg" aria-hidden="true">
            AI
          </span>
          <span>
            <strong>AI DataPilot</strong>
            <small>{t("auth.demo")}</small>
          </span>
        </div>

        <div className="auth-aside-copy">
          <h1>{t("auth.heroTitle")}</h1>
          <p>{t("auth.heroText")}</p>

          <ul className="auth-features">
            <li>
              <span aria-hidden="true">01</span>
              {t("auth.feature1")}
            </li>
            <li>
              <span aria-hidden="true">02</span>
              {t("auth.feature2")}
            </li>
            <li>
              <span aria-hidden="true">03</span>
              {t("auth.feature3")}
            </li>
          </ul>
        </div>

        <p className="auth-aside-foot">
          <span aria-hidden="true">●</span> {t("auth.secure")}
        </p>
      </aside>

      <main className="auth-main">
        {/*<div className="auth-topline">
          <LanguageSwitcher />
        </div>*/}

        <form className="auth-card" onSubmit={onSubmit}>
          <div className="auth-card-head">
            <span className="eyebrow">{t("auth.welcome")}</span>
            <h2>{t("auth.loginTitle")}</h2>
            <p>{t("auth.loginSubtitle")}</p>
          </div>

          {state.registered && (
            <div className="alert alert-success" role="status">
              <span className="alert-icon" aria-hidden="true">✓</span>
              <div className="alert-body">
                <p>{t("auth.accountCreated")}</p>
              </div>
            </div>
          )}

          {error && (
            <div className="alert alert-error" role="alert">
              <span className="alert-icon" aria-hidden="true">!</span>
              <div className="alert-body">
                <p>{error}</p>
              </div>
            </div>
          )}

          <label className="field">
            <span>{t("auth.email")}</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={onChange}
              required
              autoComplete="email"
              placeholder={t("auth.emailPlaceholder")}
            />
          </label>

          <label className="field">
            <span>{t("auth.password")}</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={onChange}
              required
              autoComplete="current-password"
              placeholder={t("auth.passwordPlaceholder")}
            />
          </label>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? t("auth.signingIn") : t("auth.signIn")}
          </button>

          <p className="auth-link">
            {t("auth.noAccount")}{" "}
            <Link to="/register">{t("auth.createAccount")}</Link>
          </p>
        </form>

        <p className="auth-legal">{t("auth.secure")}</p>
      </main>
    </div>
  );
}
