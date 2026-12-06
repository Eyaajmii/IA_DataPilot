
import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

//import LanguageSwitcher from "../components/layout/LanguageSwitcher";
import { register } from "../services/auth";
import { extractError } from "../lib/errors";
import { useAuth } from "../hooks/useAuth";

interface FormState {
  full_name: string;
  email: string;
  password: string;
  confirm: string;
}

export default function RegisterPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState<FormState>({
    full_name: "",
    email: "",
    password: "",
    confirm: "",
  });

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

    if (form.full_name.trim().length < 2) {
      setError(t("auth.nameRequired"));
      return;
    }

    if (form.password.length < 8) {
      setError(t("auth.passwordHint"));
      return;
    }

    if (form.password.length > 72) {
      setError(t("auth.passwordHint"));
      return;
    }

    if (form.password !== form.confirm) {
      setError(t("auth.passwordMismatch"));
      return;
    }

    setLoading(true);

    const email = form.email.trim().toLowerCase();

try {
  await register({
    full_name: form.full_name.trim(),
    email,
    password: form.password,
  });

  // Connexion automatique juste après l'inscription
  const profile = await login(email, form.password);
  navigate(profile.role === "admin" ? "/admin/users" : "/dashboard", {
    replace: true,
  });
} catch (err) {
  setError(extractError(err, t("auth.registerError")));
} finally {
  setLoading(false);
}
  };

  return (
    <div className="auth-shell">
      <aside className="auth-aside auth-aside-register">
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

        <form className="auth-card" onSubmit={onSubmit} noValidate>
          <div className="auth-card-head">
            <span className="eyebrow">{t("auth.start")}</span>
            <h2>{t("auth.registerTitle")}</h2>
            <p>{t("auth.registerSubtitle")}</p>
          </div>

          {error && (
            <div className="alert alert-error" role="alert">
              <span className="alert-icon" aria-hidden="true">!</span>
              <div className="alert-body">
                <p>{error}</p>
              </div>
            </div>
          )}

          <label className="field">
            <span>{t("auth.fullName")}</span>
            <input
              type="text"
              name="full_name"
              value={form.full_name}
              onChange={onChange}
              required
              minLength={2}
              maxLength={120}
              autoComplete="name"
              placeholder={t("auth.namePlaceholder")}
            />
          </label>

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

          <div className="field-row">
            <label className="field">
              <span>{t("auth.password")}</span>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={onChange}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder={t("auth.passwordPlaceholder")}
              />
            </label>

            <label className="field">
              <span>{t("auth.confirmPassword")}</span>
              <input
                type="password"
                name="confirm"
                value={form.confirm}
                onChange={onChange}
                required
                autoComplete="new-password"
                placeholder={t("auth.passwordPlaceholder")}
              />
            </label>
          </div>

          <p className="field-hint">{t("auth.passwordHint")}</p>

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? t("auth.registering") : t("auth.register")}
          </button>

          <p className="auth-link">
            {t("auth.haveAccount")}{" "}
            <Link to="/login">{t("auth.signInLink")}</Link>
          </p>
        </form>

        <p className="auth-legal">{t("auth.secure")}</p>
      </main>
    </div>
  );
}
