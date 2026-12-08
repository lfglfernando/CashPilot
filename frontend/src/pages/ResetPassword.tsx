import { useTranslation } from "react-i18next";
import LanguageSelector from "../components/LanguageSelector";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import styles from "./ResetPassword.module.scss";
import API_BASE_URL from "../services/api";

function ResetPassword() {
  const { t } = useTranslation();
  const [searchParams] = useSearchParams();
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    setMessage("");

    if (!email || !token) {
      setMessage("errors.resetLink");
      return;
    }

    if (password.length < 8) {
      setMessage("errors.passwordLength");
      return;
    }

    if (!/[A-Z]/.test(password)) { setMessage("errors.passwordUpper"); return; }
    if (!/[a-z]/.test(password)) { setMessage("errors.passwordLower"); return; }
    if (!/\d/.test(password)) { setMessage("errors.passwordNumber"); return; }

    if (password !== confirmPassword) {
      setMessage("errors.passwordsMatch");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            token,
            newPassword: password,
          }),
        }
      );


      if (!response.ok) {
        throw new Error(
          "errors.reset"
        );
      }

      setIsSuccess(true);
      setMessage("notices.passwordReset");
      setPassword("");
      setConfirmPassword("");
    } catch {
      setMessage("errors.reset");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.resetPage}>
      <section className={styles.welcomeSection}>
        <Link to="/" className={styles.logo}>
          CashPilot
        </Link>

        <div className={styles.welcomeContent}>
          <span className={styles.eyebrow}>
            {t("auth.eyebrow")}
          </span>

          <h1>{t("recovery.resetWelcome")}</h1>

          <p>
            {t("recovery.resetIntro")}
          </p>
        </div>

        <p className={styles.footerText}>
          {t("auth.footer")}
        </p>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formCard}>
          <LanguageSelector />
          <h2>{t("recovery.reset")}</h2>

          <p>{t("recovery.resetInstructions")}</p>

          {!isSuccess && (
            <form noValidate onSubmit={handleSubmit}>
              <label htmlFor="password">{t("recovery.password")}</label>

              <input
                id="password"
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={t("auth.newPassword")}
                autoComplete="new-password"
                minLength={8}
                required
              />

              <label htmlFor="confirmPassword">
                {t("auth.confirmPassword")}
              </label>

              <input
                id="confirmPassword"
                type="password"
                value={confirmPassword}
                onChange={(event) =>
                  setConfirmPassword(event.target.value)
                }
                placeholder={t("auth.confirmPasswordPlaceholder")}
                autoComplete="new-password"
                required
              />

              <button type="submit" disabled={isSubmitting}>
                {isSubmitting ? t("recovery.resetting") : t("recovery.reset")}
              </button>
            </form>
          )}

          {message && (
            <p
              className={styles.message}
              role={isSuccess ? "status" : "alert"}
            >
              {t(message)}
            </p>
          )}

          <div className={styles.backLink}>
            <Link to="/login">{t("recovery.back")}</Link>
          </div>
        </div>
      </section>
    </main>
  );
}

export default ResetPassword;
