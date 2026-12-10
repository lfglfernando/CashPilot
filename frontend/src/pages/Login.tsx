import { useTranslation } from "react-i18next";

import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import styles from "./Login.module.scss";
import API_BASE_URL from "../services/api";
import { clearAccessToken } from "../services/authStorage";
import LanguageSelector from "../components/LanguageSelector";

function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const location = useLocation();

  const registrationSuccess = (location.state as { registrationSuccess?: boolean } | null )?.registrationSuccess;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState(
    registrationSuccess ? "notices.registered" : ""
  );

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSubmitting) return;

    setError("");
    setMessage("");

    if (!email.trim() || !password) {
      setError("errors.credentialsRequired");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("errors.email");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password: password,
          twoFactorCode: requiresTwoFactor ? twoFactorCode : undefined,
        }),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 401 && JSON.stringify(data ?? {}).toLowerCase().includes("requirestwofactor")) {
          setRequiresTwoFactor(true);
          setMessage("notices.twoFactor");
          return;
        }
        setError(response.status === 401 ? "errors.credentials" : "errors.login");
        return;
      }

      if (!data?.accessToken) {
        setError("errors.login");
        return;
      }

      const storage = rememberMe ? localStorage : sessionStorage;

      clearAccessToken();
      storage.setItem("cashPilotToken", data.accessToken);

      navigate("/dashboard");
    } catch {
      setError("errors.login");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className={styles.loginPage}>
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
            {t("auth.loginTitle")}
          </h1>

          <p>
            {t("auth.loginIntro")}
          </p>

          <div className={styles.benefits}>
            <div>{t("auth.track")}</div>
            <div>{t("auth.monitor")}</div>
            <div>{t("auth.decisions")}</div>
          </div>
        </div>

        <p className={styles.footerText}>
          {t("auth.footer")}
        </p>
      </section>

      <section className={styles.formSection}>
        <div className={styles.loginCard}>
          <div className={styles.language}><LanguageSelector /></div>
          <div className={styles.cardHeading}>
            <h2>{t("auth.welcome")}</h2>
            <p>{t("auth.loginSubtitle")}</p>
          </div>

          <form onSubmit={handleSubmit} noValidate>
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
              <div className={styles.passwordLabel}>
                <label htmlFor="password">{t("auth.password")}</label>
                <Link
                    to="/forgot-password"
                    className={styles.forgotPassword}
                  >
                    {t("auth.forgot")}
                  </Link>
              </div>

              <div className={styles.passwordInput}>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder={t("auth.passwordPlaceholder")}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  autoComplete="current-password"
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
            </div>
                        {requiresTwoFactor && (
              <div className={styles.formGroup}>
                <label htmlFor="twoFactorCode">
                  {t("auth.authenticatorCode")}
                </label>

                <input
                  id="twoFactorCode"
                  type="text"
                  placeholder={t("auth.authenticatorCodePlaceholder")}
                  value={twoFactorCode}
                  onChange={(event) =>
                    setTwoFactorCode(event.target.value.replace(/\D/g, "").slice(0, 6))
                  }
                  maxLength={6}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                />
              </div>
            )}

            <label className={styles.rememberMe}>
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(event) => setRememberMe(event.target.checked)}
              />
              <span>{t("auth.remember")}</span>
            </label>

            {error && (
              <div className={styles.errorMessage} role="alert">
                {t(error)}
              </div>
            )}

            {message && (
              <div className={styles.successMessage} role="status">
                {t(message)}
              </div>
            )}
            <button type="submit" className={styles.loginButton} disabled={isSubmitting}>
              {isSubmitting ? t("auth.loggingIn") : t("auth.login")}
            </button>
          </form>

          <div className={styles.registerLink}>
            {t("auth.noAccount")}{" "}
            <Link to="/register">{t("auth.createLink")}</Link>
          </div>

          <div className={styles.securityNote}>
            {t("auth.privacyNote")}
          </div>
        </div>
      </section>
    </main>
  );
}

export default Login;
