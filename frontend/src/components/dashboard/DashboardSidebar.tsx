import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSelector from "../LanguageSelector";
import API_BASE_URL from "../../services/api";
import { getAccessToken, clearAccessToken } from "../../services/authStorage";
import "./DashboardSidebar.css";

interface UserProfile {
  fullName: string;
  email: string;
  profilePhoto: string | null;
}

function DashboardSidebar() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<UserProfile | null>(null);

  useEffect(() => {
    async function loadProfile() {
      const token = getAccessToken();

      if (!token) return;

      try {
        const response = await fetch(`${API_BASE_URL}/profile/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setProfile(data);
        }
      } catch (error) {
        console.error("Unable to load sidebar profile:", error);
      }
    }

    loadProfile();
  }, []);

  function handleLogout() {
    const confirmed = window.confirm(
      t("navigation.confirmLogout")
    );

    if (!confirmed) return;

    clearAccessToken();

    navigate("/login");
  }

  return (
    <aside className="dashboard-sidebar">
      <div className="sidebar-brand">
        CashPilot
      </div>

      <div className="sidebar-section">
        <LanguageSelector sidebar />
        <NavLink
          to="/dashboard"
          title={t("navigation.dashboard")}
          end
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          <span>▦</span>
          {t("navigation.dashboard")}
        </NavLink>

        <div className="sidebar-link disabled">
          <span>↗</span> {t("navigation.income")}
        </div>

        <div className="sidebar-link disabled">
          <span>↙</span> {t("navigation.expenses")}
        </div>

        <NavLink
          to="/transactions"
          title={t("navigation.transactions")}
          end
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }>
          <span>⇄</span> {t("navigation.transactions")}
        </NavLink>

        <div className="sidebar-link disabled">
          <span>▤</span> {t("navigation.reports")}
        </div>
      </div>

      <div className="sidebar-section">
        <p className="sidebar-heading">{t("navigation.other")}</p>

        <NavLink
          to="/calculators/product-profit"
          title={t("navigation.calculators")}
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          <span aria-hidden="true">▣</span>
          {t("navigation.calculators")}
        </NavLink>
        <NavLink
          to="/products/compare"
          title={t("products.title")}
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          <span aria-hidden="true">⇆</span>
          {t("products.title")}
        </NavLink>

        <NavLink
          to="/profile"
          title={t("navigation.profile")}
          className={({ isActive }) =>
            isActive ? "sidebar-link active" : "sidebar-link"
          }
        >
          <span>👤</span>
          {t("navigation.profile")}
        </NavLink>

        <div className="sidebar-link disabled">
          <span>⚙</span> {t("navigation.settings")}
        </div>
      </div>

      <div className="sidebar-bottom">
        <div className="sidebar-profile">
          {profile?.profilePhoto ? (
            <img
              src={profile.profilePhoto}
              alt={t("navigation.profile")}
              className="profile-avatar profile-avatar-image"
            />
          ) : (
            <div className="profile-avatar">
              {profile?.fullName?.charAt(0).toUpperCase() || "U"}
            </div>
          )}

          <div className="profile-info">
            <strong>{profile?.fullName || t("navigation.businessUser")}</strong>
            <span>{profile?.email || t("navigation.account")}</span>
          </div>
        </div>

        <button
          type="button"
          className="sidebar-logout"
          onClick={handleLogout}
          title={t("navigation.logout")}
        >
          <span>↪</span>
          {t("navigation.logout")}
        </button>
      </div>
    </aside>
  );
}

export default DashboardSidebar;
