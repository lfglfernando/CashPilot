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
        }),
      });

      if (!response.ok) {
        setError(response.status === 401 ? "errors.credentials" : "errors.login");
        return;
      }

      const data = await response.json();
      if (!data.accessToken) {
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
        <Link to="/" className={styles.logo}>
          CashPilot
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
                <button
                  type="button"
                  className={styles.forgotPassword}
                  onClick={() =>
                    setMessage("notices.recovery")
                  }
                >
                  {t("auth.forgot")}
                </button>
                <label htmlFor="password">Password</label>
                <Link
                    to="/forgot-password"
                    className={styles.forgotPassword}
                  >
                    Forgot Password?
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
                  Authenticator Code
                </label>

                <input
                  id="twoFactorCode"
                  type="text"
                  placeholder="Enter your 6-digit code"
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
