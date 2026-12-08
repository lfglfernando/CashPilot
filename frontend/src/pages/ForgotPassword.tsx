import { useTranslation } from "react-i18next";
import LanguageSelector from "../components/LanguageSelector";
import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import styles from "./ForgotPassword.module.scss";
import API_BASE_URL from "../services/api";

function ForgotPassword() {
  const { t } = useTranslation();
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) { setMessage("errors.email"); return; }
    setIsSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.trim() }),
        }
      );


      if (!response.ok) {
        throw new Error("errors.recovery");
      }

      setMessage("notices.recoverySent");
    } catch {
      setMessage("errors.recovery");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.forgotPage}>
      <section className={styles.welcomeSection}>
        <Link to="/" className={styles.logo}>
          CashPilot
        </Link>

        <div className={styles.welcomeContent}>
          <span className={styles.eyebrow}>
            {t("auth.eyebrow")}
          </span>

          <h1>{t("recovery.welcome")}</h1>

          <p>
            {t("recovery.intro")}
          </p>
        </div>

        <p className={styles.footerText}>
          {t("auth.footer")}
        </p>
      </section>

      <section className={styles.formSection}>
        <div className={styles.formCard}>
          <LanguageSelector />
          <h2>{t("auth.forgot")}</h2>

          <p>
            {t("recovery.instructions")}
          </p>

          <form noValidate onSubmit={handleSubmit}>
            <label htmlFor="email">{t("recovery.email")}</label>

            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              autoComplete="email"
              required
            />

            <button type="submit" disabled={isSubmitting}>
              {isSubmitting ? t("recovery.sending") : t("recovery.send")}
            </button>
          </form>

          {message && (
            <p className={styles.message} role="status">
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

export default ForgotPassword;
