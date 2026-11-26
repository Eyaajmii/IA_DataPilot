import { useTranslation } from "react-i18next";

import { LANGUAGES } from "../../i18n";
import Icon from "../common/Icon";

export default function LanguageSwitcher() {
  const { i18n, t } = useTranslation();

  return (
    <label className="language-switcher" title={t("nav.language")}>
      <Icon name="globe" size={16} />
      <select
        value={i18n.language}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
        aria-label={t("nav.language")}
      >
        {LANGUAGES.map((language) => (
          <option key={language.code} value={language.code}>
            {language.label}
          </option>
        ))}
      </select>
    </label>
  );
}
