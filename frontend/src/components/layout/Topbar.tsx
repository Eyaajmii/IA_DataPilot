import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../hooks/useAuth";
import Icon from "../common/Icon";
//import LanguageSwitcher from "./LanguageSwitcher";

interface Props {
  onMenu: () => void;
}

export default function Topbar({ onMenu }: Props) {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const section = (() => {
    if (location.pathname.startsWith("/datasets/")) return t("nav.datasets");
    if (location.pathname.startsWith("/datasets")) return t("nav.datasets");
    if (location.pathname.startsWith("/upload")) return t("nav.upload");
    if (location.pathname.startsWith("/history")) return t("nav.history");
    if (location.pathname.startsWith("/admin")) return t("nav.admin");
    return t("nav.dashboard");
  })();

  const initials = (user?.full_name || user?.email || "?")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  return (
    <header className="topbar">
      <button
        type="button"
        className="icon-button topbar-menu"
        onClick={onMenu}
        aria-label={t("nav.menu")}
      >
        <Icon name="menu" />
      </button>

      <div className="topbar-title">
        <span className="topbar-section">{section}</span>
        <span className="topbar-brand">AI DataPilot</span>
      </div>

      <div className="topbar-actions">
        {/* <LanguageSwitcher /> */}
        <span className="topbar-user" title={user?.email}>
          <span className="avatar avatar-sm">{initials}</span>
          <span className="topbar-user-name">{user?.full_name}</span>
        </span>
        <button
          type="button"
          className="icon-button"
          title={t("nav.logout")}
          aria-label={t("nav.logout")}
          onClick={() => {
            logout();
            navigate("/login", { replace: true });
          }}
        >
          <Icon name="logout" />
        </button>
      </div>
    </header>
  );
}
