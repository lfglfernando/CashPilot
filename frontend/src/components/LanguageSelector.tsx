import { useId, useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";
import { languages } from "../i18n";
import styles from "./LanguageSelector.module.scss";

const narrowScreen = () => window.matchMedia("(max-width: 480px)").matches;
function subscribeToScreen(onChange: () => void) {
  const query = window.matchMedia("(max-width: 480px)");
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

function LanguageSelector({ sidebar = false }: { sidebar?: boolean }) {
  const id = useId();
  const { t, i18n } = useTranslation();
  const compact = useSyncExternalStore(subscribeToScreen, narrowScreen, () => false) && sidebar;

  return (
    <div className={`${styles.selector} ${sidebar ? styles.sidebar : ""}`}>
      <label htmlFor={id}>{t("language")}</label>
      <select
        id={id}
        value={i18n.resolvedLanguage ?? "en"}
        onChange={(event) => void i18n.changeLanguage(event.target.value)}
      >
        {languages.map(({ code, label }) => (
          <option key={code} value={code} lang={code} aria-label={label}>
            {compact ? code.toUpperCase() : label}
          </option>
        ))}
      </select>
    </div>
  );
}

export default LanguageSelector;
