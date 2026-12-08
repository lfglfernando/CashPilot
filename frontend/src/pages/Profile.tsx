import { useTranslation } from "react-i18next";

import { useEffect, useState, type ChangeEvent } from "react";
import { getAccessToken } from "../services/authStorage";
import API_BASE_URL from "../services/api";
import DashboardPage from "../components/dashboard/DashboardPage";
import styles from "./Profile.module.scss";
import AuthenticatorSetup from "./AuthenticatorSetup";

interface UserProfile {
  fullName: string;
  email: string;
  phoneNumber: string | null;
  recoveryEmail: string | null;
  profilePhoto: string | null;
  twoFactorEnabled: boolean;
}

function Profile() {
  const { t } = useTranslation();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  // const [success, setSuccess] = useState("");
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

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

  function updateProfileField(
    field: "fullName" | "phoneNumber" | "recoveryEmail",
    value: string
  ) {
    setProfile((current) =>
      current ? { ...current, [field]: value } : current
    );
    // setSuccess("");
    setError("");
  }

  async function handleSaveProfile() {
    if (!profile || savingProfile) return;
    if (!profile.fullName.trim()) { setError("errors.fullName"); return; }
    if (profile.recoveryEmail && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(profile.recoveryEmail)) { setError("errors.recoveryEmail"); return; }

    const token = getAccessToken();

    if (!token) {
      setError("errors.session");
      return;
    }

    setSavingProfile(true);
    setError("");
    // setSuccess("");

    try {
      const response = await fetch(`${API_BASE_URL}/profile/me`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: profile.fullName,
          phoneNumber: profile.phoneNumber,
          recoveryEmail: profile.recoveryEmail,
        }),
      });

      if (!response.ok) {
        throw new Error("errors.profileSave");
      }

      setSuccess("notices.profileSaved");
    } catch {
      setError(
        "errors.profileSave"
      );
    } finally {
      setSavingProfile(false);
    }
  }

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
      // setSuccess("");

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

        setSuccess("notices.photoSaved");
      } catch {
        setError(
          "errors.photo"
        );
      } finally {
        setSavingPhoto(false);
      }
    };

    reader.readAsDataURL(file);
  }

  return (
    <DashboardPage
      title={t("profile.title")}
      description={t("profile.intro")}
      error={error ? t(error) : ""}
    >

        {loading && <p>{t("profile.loading")}</p>}
        {success && <div className={styles.success} role="status">{t(success)}</div>}

      {profile && !loading && (
        <>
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
                <label htmlFor="fullName">{t("auth.fullName")}</label>
                <input
                  id="fullName"
                  type="text"
                  className={styles.input}
                  value={profile.fullName || ""}
                  onChange={(event) =>
                    updateProfileField("fullName", event.target.value)
                  }
                  required
                />
              </div>

              <div className={styles.field}>
                <label>{t("auth.email")}</label>
                <p>{profile.email}</p>
              </div>

              <div className={styles.field}>
                <label htmlFor="phoneNumber">{t("profile.phone")}</label>
                <input
                  id="phoneNumber"
                  type="tel"
                  className={styles.input}
                  value={profile.phoneNumber || ""}
                  onChange={(event) =>
                    updateProfileField("phoneNumber", event.target.value)
                  }
                  placeholder={t("profile.phonePlaceholder")}
                />
              </div>

              <div className={styles.field}>
                <label htmlFor="recoveryEmail">{t("profile.recovery")}</label>
                <input
                  id="recoveryEmail"
                  type="email"
                  className={styles.input}
                  value={profile.recoveryEmail || ""}
                  onChange={(event) =>
                    updateProfileField("recoveryEmail", event.target.value)
                  }
                  placeholder={t("profile.recoveryPlaceholder")}
                />
              </div>

              <button
                type="button"
                className={styles.saveButton}
                onClick={handleSaveProfile}
                disabled={savingProfile}
              >
                {savingProfile ? t("profile.saving") : t("common.save")}
              </button>
            </div>
          </section>

          <AuthenticatorSetup
            email={profile.email}
            enabled={profile.twoFactorEnabled}
            onStatusChange={(enabled) =>
              setProfile((current) =>
                current
                  ? { ...current, twoFactorEnabled: enabled }
                  : current
              )
            }
            />
          </>
        )}  
    </DashboardPage>
  );
}

export default Profile;
