import { useTranslation } from "react-i18next";

import { useEffect, useState, type ChangeEvent } from "react";
import { Link } from "react-router-dom";
import API_BASE_URL from "../services/api";
import { getAccessToken } from "../services/authStorage";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import styles from "./Profile.module.scss";

interface UserProfile {
  fullName: string;
  email: string;
  phoneNumber: string | null;
  recoveryEmail: string | null;
  profilePhoto: string | null;
}

function Profile() {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);

  useEffect(() => {
    async function loadProfile() {
      const token = getAccessToken();

      if (!token) {
        setError("errors.profileLogin");
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/profile/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (!response.ok) {
          throw new Error("errors.profile");
        }

        const data = await response.json();
        setProfile(data);
      } catch {
        setError("errors.profile");
      } finally {
        setLoading(false);
      }
    }

    loadProfile();
  }, []);

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setError("errors.image");
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("errors.imageSize");
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const photo = reader.result as string;

      const token = getAccessToken();

      if (!token) {
        setError("errors.session");
        return;
      }

      setSavingPhoto(true);
      setError("");

      try {
        const response = await fetch(`${API_BASE_URL}/profile/me/photo`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ profilePhoto: photo }),
        });

        if (!response.ok) {
          throw new Error("errors.photo");
        }

        setProfile((current) =>
          current ? { ...current, profilePhoto: photo } : current
        );
      } catch {
        setError("errors.photo");
      } finally {
        setSavingPhoto(false);
      }
    };

    reader.readAsDataURL(file);
  }

  return (
    <div className={styles.layout}>
      <DashboardSidebar />

      <main className={styles.profilePage}>
        <header className={styles.header}>
          <div>
            <h1>{t("profile.title")}</h1>
            <p>{t("profile.intro")}</p>
          </div>
          <Link to="/dashboard" className={styles.backLink}>
            {t("profile.back")}
          </Link>
        </header>

        {loading && <p>{t("profile.loading")}</p>}

        {error && <div className={styles.error} role="alert">{t(error)}</div>}

        {profile && !loading && (
          <section className={styles.profileCard}>
            <div className={styles.photoSection}>
              {profile.profilePhoto ? (
                <img
                  src={profile.profilePhoto}
                  alt={t("profile.photoAlt")}
                  className={styles.avatar}
                />
              ) : (
                <div className={styles.avatarPlaceholder}>
                  {profile.fullName?.charAt(0).toUpperCase() || "U"}
                </div>
              )}

              <label className={styles.uploadButton}>
                {savingPhoto ? t("profile.saving") : t("profile.changePhoto")}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  disabled={savingPhoto}
                  hidden
                />
              </label>

              <span className={styles.photoHint}>
                {t("profile.photoHint")}
              </span>
            </div>

            <div className={styles.details}>
              <h2>{t("profile.personal")}</h2>

              <div className={styles.field}>
                <label>{t("auth.fullName")}</label>
                <p>{profile.fullName || t("profile.missing")}</p>
              </div>

              <div className={styles.field}>
                <label>{t("auth.email")}</label>
                <p>{profile.email}</p>
              </div>

              <div className={styles.field}>
                <label>{t("profile.phone")}</label>
                <p>{profile.phoneNumber || t("profile.missing")}</p>
              </div>

              <div className={styles.field}>
                <label>{t("profile.recovery")}</label>
                <p>{profile.recoveryEmail || t("profile.missing")}</p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}

export default Profile;
