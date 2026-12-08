import { useTranslation } from "react-i18next";
import { getAccessToken } from "../services/authStorage";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import API_BASE_URL from "../services/api";
import styles from "./AuthenticatorSetup.module.scss";

interface AuthenticatorSetupProps {
  email: string;
  enabled: boolean;
  onStatusChange: (enabled: boolean) => void;
}

function AuthenticatorSetup({
  email,
  enabled,
  onStatusChange,
}: AuthenticatorSetupProps) {
  const { t } = useTranslation();
  const [sharedKey, setSharedKey] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showSetup, setShowSetup] = useState(false);

  const getToken = getAccessToken;

  async function startSetup() {
    const token = getToken();

    if (!token) {
      setError("errors.session");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/manage/2fa`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({}),
      });

      const data = await response.json();

      if (!response.ok || !data.sharedKey) {
        throw new Error("errors.authSetup");
      }

      setSharedKey(data.sharedKey);
      setShowSetup(true);
    } catch {
      setError(
        "errors.authSetup"
      );
    } finally {
      setLoading(false);
    }
  }

  async function enableAuthenticator() {
    const token = getToken();

    if (!token) {
      setError("errors.session");
      return;
    }

    if (!/^\d{6}$/.test(verificationCode)) {
      setError("errors.authCode");
      return;
    }

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/manage/2fa`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          enable: true,
          twoFactorCode: verificationCode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error("errors.authEnable");
      }

      setRecoveryCodes(data.recoveryCodes || []);
      setShowSetup(false);
      setSharedKey("");
      setVerificationCode("");
      onStatusChange(true);
      setMessage("notices.authEnabled");
    } catch {
      setError(
        "errors.authEnable"
      );
    } finally {
      setLoading(false);
    }
  }

  async function disableAuthenticator() {
    const token = getToken();

    if (!token) {
      setError("errors.session");
      return;
    }

    const confirmed = window.confirm(
      t("security.confirmDisable")
    );

    if (!confirmed) return;

    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/auth/manage/2fa`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ enable: false }),
      });

      if (!response.ok) {
        throw new Error("errors.authDisable");
      }

      setRecoveryCodes([]);
      onStatusChange(false);
      setMessage("notices.authDisabled");
    } catch {
      setError(
        "errors.authDisable"
      );
    } finally {
      setLoading(false);
    }
  }

  const authenticatorUri =
    sharedKey && email
      ? `otpauth://totp/${encodeURIComponent(
          `CashPilot:${email}`
        )}?secret=${encodeURIComponent(
          sharedKey
        )}&issuer=CashPilot&digits=6&period=30`
      : "";

  return (
   <section className={styles.authenticator}>
      <h2>{t("security.title")}</h2>

      <p>
        {t("security.intro")}
      </p>

      <p>
        {t("security.status")}: <strong>{enabled ? t("security.enabled") : t("security.disabled")}</strong>
      </p>

      {error && <p role="alert">{t(error)}</p>}
      {message && <p role="status">{t(message)}</p>}

      {!enabled && !showSetup && (
        <button type="button" onClick={startSetup} disabled={loading}>
          {loading ? t("security.preparing") : t("security.enable")}
        </button>
      )}

      {showSetup && (
        <div>
          <h3>{t("security.setup")}</h3>

          <p>
            {t("security.scan")}
          </p>

          <QRCodeSVG value={authenticatorUri} size={200} title={t("security.scan")} />

          <p>{t("security.manual")}</p>
          <p className={styles.secretKey}><strong>{sharedKey}</strong></p>

          <label htmlFor="authenticatorCode">
            {t("security.code")}
          </label>

          <input
            id="authenticatorCode"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={verificationCode}
            onChange={(event) =>
              setVerificationCode(
                event.target.value.replace(/\D/g, "").slice(0, 6)
              )
            }
            placeholder="000000"
          />

          <button
            type="button"
            onClick={enableAuthenticator}
            disabled={loading}
          >
            {loading ? t("security.verifying") : t("security.verify")}
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSetup(false);
              setSharedKey("");
              setVerificationCode("");
            }}
            disabled={loading}
          >
            {t("common.cancel")}
          </button>
        </div>
      )}

      {enabled && (
        <button
          type="button"
          onClick={disableAuthenticator}
          disabled={loading}
        >
          {loading ? t("security.processing") : t("security.disable")}
        </button>
      )}

      {recoveryCodes.length > 0 && (
        <div>
          <h3>{t("security.codes")}</h3>

          <p>
            {t("security.codesHint")}
          </p>

          <ul>
            {recoveryCodes.map((code) => (
              <li key={code}>{code}</li>
            ))}
          </ul>

          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(recoveryCodes.join("\n"));
                setError("");
                setMessage("notices.codesCopied");
              } catch {
                setError("errors.copyCodes");
              }
            }}
          >
            {t("security.copy")}
          </button>

          <button
            type="button"
            onClick={() => setRecoveryCodes([])}
          >
            {t("security.saved")}
          </button>
        </div>
      )}
    </section>
  );
}

export default AuthenticatorSetup;
