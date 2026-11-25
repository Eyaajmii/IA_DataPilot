import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";

import Icon from "../components/common/Icon";
import { useAuth } from "../hooks/useAuth";

type FeatureIconName = "import" | "quality" | "cleaning" | "charts" | "ml" | "assistant";

function FeatureIcon({ name }: { name: FeatureIconName }) {
  const common = {
    width: 24,
    height: 24,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.7,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };

  switch (name) {
    case "import":
      return (
        <svg {...common}>
          <path d="M12 3v11" />
          <path d="m8 10 4 4 4-4" />
          <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
        </svg>
      );
    case "quality":
      return (
        <svg {...common}>
          <path d="M12 3 5 6v6c0 4.2 2.9 7.3 7 9 4.1-1.7 7-4.8 7-9V6l-7-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "cleaning":
      return (
        <svg {...common}>
          <path d="m5 5 6 6" />
          <path d="M14 4.5 19.5 10" />
          <path d="m11 11 7 7a1.4 1.4 0 0 1-2 2l-7-7" />
          <path d="M4 15.5 8.5 20" />
        </svg>
      );
    case "charts":
      return (
        <svg {...common}>
          <path d="M4 20V4" />
          <path d="M4 20h16" />
          <path d="M8 16v-5" />
          <path d="M13 16V7" />
          <path d="M18 16v-8" />
        </svg>
      );
    case "ml":
      return (
        <svg {...common}>
          <circle cx="6" cy="6" r="2.2" />
          <circle cx="18" cy="6" r="2.2" />
          <circle cx="12" cy="18" r="2.2" />
          <path d="m8 7 2.7 8.2" />
          <path d="m16 7-2.7 8.2" />
          <path d="M8.2 6h7.6" />
        </svg>
      );
    case "assistant":
      return (
        <svg {...common}>
          <path d="M20 14a3 3 0 0 1-3 3H8l-4 4V6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v8Z" />
          <path d="M8 9h8" />
          <path d="M8 12h5" />
        </svg>
      );
  }
}

const features: { icon: FeatureIconName; titleKey: string; textKey: string }[] = [
  { icon: "import", titleKey: "landing.f1Title", textKey: "landing.f1Text" },
  { icon: "quality", titleKey: "landing.f2Title", textKey: "landing.f2Text" },
  { icon: "cleaning", titleKey: "landing.f3Title", textKey: "landing.f3Text" },
  { icon: "charts", titleKey: "landing.f4Title", textKey: "landing.f4Text" },
  { icon: "ml", titleKey: "landing.f5Title", textKey: "landing.f5Text" },
  { icon: "assistant", titleKey: "landing.f6Title", textKey: "landing.f6Text" },
];

const steps = [
  { titleKey: "landing.s1Title", textKey: "landing.s1Text" },
  { titleKey: "landing.s2Title", textKey: "landing.s2Text" },
  { titleKey: "landing.s3Title", textKey: "landing.s3Text" },
  { titleKey: "landing.s4Title", textKey: "landing.s4Text" },
];

const stats = [
  { valueKey: "landing.stat1Value", labelKey: "landing.stat1Label" },
  { valueKey: "landing.stat2Value", labelKey: "landing.stat2Label" },
  { valueKey: "landing.stat3Value", labelKey: "landing.stat3Label" },
];

const issues = [
  { key: "landing.previewIssue1", severity: "high" },
  { key: "landing.previewIssue2", severity: "medium" },
  { key: "landing.previewIssue3", severity: "medium" },
];

export default function LandingPage() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const workspace = user ? "/dashboard" : "/register";

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">

            <h1>
              {t("landing.title")}
              <span className="title-accent"> {t("landing.titleAccent")}</span>
            </h1>

            <p className="hero-subtitle">{t("landing.subtitle")}</p>

            <div className="hero-actions">
              <Link to={workspace} className="btn btn-primary btn-lg">
                {user ? t("nav.workspace") : t("landing.ctaPrimary")}
              </Link>
              <a href="#features" className="btn btn-secondary btn-lg">
                {t("landing.ctaSecondary")}
              </a>
            </div>

            <dl className="hero-stats">
              {stats.map((stat) => (
                <div className="hero-stat" key={stat.valueKey}>
                  <dt>{t(stat.valueKey)}</dt>
                  <dd>{t(stat.labelKey)}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="hero-visual" aria-hidden="true">
            <div className="preview-card">
              <div className="preview-head">
                <div className="preview-file">
                  <span className="file-badge">XLSX</span>
                  <div>
                    <strong>{t("landing.previewFile")}</strong>
                    <small>{t("landing.previewTitle")}</small>
                  </div>
                </div>
                <span className="preview-status">{t("landing.previewStatus")}</span>
              </div>

              <div className="preview-body">
                <div className="score-block">
                  <div
                    className="score-ring"
                    style={{
                      background:
                        "conic-gradient(var(--accent) 0 82%, var(--line) 82% 100%)",
                    }}
                  >
                    <span>{t("landing.previewScore")}</span>
                  </div>
                  <div>
                    <small>{t("landing.previewScoreLabel")}</small>
                    <strong className="score-trend">{t("landing.previewTrend")}</strong>
                  </div>
                </div>

                <div className="issue-list">
                  <span className="issue-title">{t("landing.previewIssues")}</span>
                  {issues.map((issue) => (
                    <div className="issue-row" key={issue.key}>
                      <span className={`issue-dot ${issue.severity}`} />
                      <span>{t(issue.key)}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="preview-footer">
                <span className="preview-action">
                  {t("landing.previewAction")} →
                </span>
                <div className="preview-bars">
                  <span style={{ height: "35%" }} />
                  <span style={{ height: "62%" }} />
                  <span style={{ height: "48%" }} />
                  <span style={{ height: "84%" }} />
                  <span style={{ height: "70%" }} />
                  <span style={{ height: "94%" }} />
                </div>
              </div>
            </div>

            <div className="floating-note floating-note-top">
              <span className="floating-icon">
                <Icon name="chart" size={17} />
              </span>
              <div>
                <strong>{t("landing.previewTypesTitle")}</strong>
                <small>{t("landing.previewTypesText")}</small>
              </div>
            </div>

            <div className="floating-note floating-note-bottom">
              <span className="floating-icon accent">AI</span>
              <div>
                <strong>{t("landing.previewQuestionTitle")}</strong>
                <small>{t("landing.previewQuestionText")}</small>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section" id="features">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t("landing.featuresEyebrow")}</span>
            <h2>{t("landing.featuresTitle")}</h2>
            <p>{t("landing.featuresText")}</p>
          </div>

          <div className="feature-grid">
            {features.map((feature) => (
              <article className="feature-card" key={feature.titleKey}>
                <span className="feature-icon">
                  <FeatureIcon name={feature.icon} />
                </span>
                <h3>{t(feature.titleKey)}</h3>
                <p>{t(feature.textKey)}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-alt" id="how">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">{t("landing.howEyebrow")}</span>
            <h2>{t("landing.howTitle")}</h2>
          </div>

          <ol className="steps">
            {steps.map((step, index) => (
              <li className="step" key={step.titleKey}>
                <span className="step-number">{String(index + 1).padStart(2, "0")}</span>
                <h3>{t(step.titleKey)}</h3>
                <p>{t(step.textKey)}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="cta-band">
            <div>
              <h2>{t("landing.ctaTitle")}</h2>
              <p>{t("landing.ctaText")}</p>
            </div>
            <Link to={workspace} className="btn btn-light btn-lg">
              {user ? t("nav.workspace") : t("landing.ctaButton")}
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
