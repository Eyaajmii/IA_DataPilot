import { NavLink } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { useAuth } from "../../hooks/useAuth";
import Icon, { type IconName } from "../common/Icon";

interface Props {
  open: boolean;
  onNavigate: () => void;
}

interface Item {
  to: string;
  label: string;
  icon: IconName;
  adminOnly?: boolean;
}

export default function Sidebar({ open, onNavigate }: Props) {
  const { t } = useTranslation();
  const { user } = useAuth();

  const items: Item[] = [
    { to: "/dashboard", label: t("nav.dashboard"), icon: "dashboard" },
    { to: "/datasets", label: t("nav.datasets"), icon: "database" },
    { to: "/upload", label: t("nav.upload"), icon: "upload" },
    { to: "/history", label: t("nav.history"), icon: "history" },
    { to: "/admin", label: t("nav.admin"), icon: "shield", adminOnly: true },
  ];

  const initials = (user?.full_name || user?.email || "?")
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand">
        <span className="brand-mark">
          <Icon name="spark" size={22} />
        </span>
        <span className="brand-text">
          <strong>AI DataPilot</strong>
          <small>{t("app.tagline")}</small>
        </span>
      </div>

      <nav className="sidebar-nav" aria-label={t("nav.menu")}>
        {items
          .filter((item) => !item.adminOnly || user?.role === "admin")
          .map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onNavigate}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon name={item.icon} size={19} />
              <span>{item.label}</span>
            </NavLink>
          ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <span className="avatar">{initials}</span>
          <span className="sidebar-user-info">
            <strong>{user?.full_name}</strong>
            <small>{user?.email}</small>
          </span>
        </div>
        <div className="sidebar-note">
          <Icon name="shield" size={14} />
          <span>{t("auth.secure")}</span>
        </div>
      </div>
    </aside>
  );
}
