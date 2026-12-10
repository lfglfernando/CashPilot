import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import styles from "./Register.module.scss";
import API_BASE_URL from "../services/api";
import LanguageSelector from "../components/LanguageSelector";

function Register() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [confirmEmail, setConfirmEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (
      !fullName.trim() ||
      !email.trim() ||
      !confirmEmail.trim() ||
      !password ||
      !confirmPassword
    ) {
      setError("errors.required");
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(email.trim())) {
      setError("errors.email");
      return;
    }

    if (email.trim().toLowerCase() !== confirmEmail.trim().toLowerCase()) {
      setError("errors.emailsMatch");
      return;
    }

    if (password.length < 8) {
      setError("errors.passwordLength");
      return;
    }

    if (!/[A-Z]/.test(password)) {
      setError("errors.passwordUpper");
      return;
    }

    if (!/[a-z]/.test(password)) {
      setError("errors.passwordLower");
      return;
    }

    if (!/[0-9]/.test(password)) {
      setError("errors.passwordNumber");
      return;
    }

    if (password !== confirmPassword) {
      setError("errors.passwordsMatch");
      return;
    }

    if (!acceptedTerms) {
      setError("errors.terms");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/register-custom`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          password: password,
        }),
      });

      if (!response.ok) {
        const data = await response.json().catch(() => null);
        // Older API versions expose Identity descriptions instead of error codes.
        const duplicate = typeof data?.message === "string" && /already (taken|exists)/i.test(data.message);
        setError(duplicate ? "errors.emailUsed" : "errors.register");
        return;
      }

      navigate("/login", {
        state: { registrationSuccess: true },
      });
    } catch {
      setError("errors.register");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.registerPage}>
      <section className={styles.welcomeSection}>
         {/* Brand and Logo */}
        <Link to="/" className={styles.brand}>
          <img
            src="/images/logo.png"
            alt="CashPilot Logo"
            className={styles.logo}
          />
          <span>CashPilot</span>
        </Link>

        <div className={styles.welcomeContent}>
          <span className={styles.eyebrow}>{t("auth.eyebrow")}</span>

          <h1>
            {t("auth.registerTitle")}
          </h1>

          <p>
            {t("auth.registerIntro")}
          </p>

          <div className={styles.benefits}>
            <div>{t("auth.organize")}</div>
            <div>{t("auth.track")}</div>
            <div>{t("auth.profitability")}</div>
            <div>{t("auth.confidence")}</div>
          </div>
        </div>

        <p className={styles.footerText}>
          {t("auth.footer")}
        </p>
      </section>

      <section className={styles.formSection}>
        <div className={styles.registerCard}>
          <div className={styles.language}><LanguageSelector /></div>
          <div className={styles.cardHeading}>
            <h2>{t("auth.create")}</h2>
            <p>{t("auth.registerSubtitle")}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className={styles.formGroup}>
              <label htmlFor="fullName">{t("auth.fullName")}</label>
              <input
                id="fullName"
                type="text"
                placeholder={t("auth.namePlaceholder")}
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                autoComplete="name"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="email">{t("auth.email")}</label>
              <input
                id="email"
                type="email"
                placeholder={t("auth.emailPlaceholder")}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                autoComplete="email"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirmEmail">{t("auth.confirmEmail")}</label>
              <input
                id="confirmEmail"
                type="email"
                placeholder={t("auth.confirmEmailPlaceholder")}
                value={confirmEmail}
                onChange={(event) => setConfirmEmail(event.target.value)}
                autoComplete="off"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password">{t("auth.password")}</label>
              <div className={styles.passwordInput}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.newPassword")}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className={styles.showPassword}
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                >
                  {showPassword ? t("auth.hide") : t("auth.show")}
                </button>
              </div>
              <p className={styles.passwordHint}>
                {t("auth.passwordHint")}
              </p>
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirmPassword">{t("auth.confirmPassword")}</label>
              <div className={styles.passwordInput}>
                <input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder={t("auth.confirmPasswordPlaceholder")}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className={styles.showPassword}
                  onClick={() =>
                    setShowConfirmPassword(!showConfirmPassword)
                  }
                  aria-label={
                    showConfirmPassword ? t("auth.hidePassword") : t("auth.showPassword")
                  }
                >
                  {showConfirmPassword ? t("auth.hide") : t("auth.show")}
                </button>
              </div>
            </div>

            <label className={styles.terms}>
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(event) => setAcceptedTerms(event.target.checked)}
              />
              <span>
                {t("auth.terms")}
              </span>
            </label>

            {error && (
              <div className={styles.errorMessage} role="alert">
                {t(error)}
              </div>
            )}

            <button type="submit" className={styles.registerButton} disabled={isSubmitting}>
              {isSubmitting ? t("auth.creating") : t("auth.create")}
            </button>
          </form>

          <div className={styles.loginLink}>
            {t("auth.hasAccount")} <Link to="/login">{t("auth.login")}</Link>
          </div>

          <div className={styles.securityNote}>
            {t("auth.privacyNote")}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Register;
