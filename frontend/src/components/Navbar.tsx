import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import LanguageSelector from "./LanguageSelector";
import styles from "./Navbar.module.scss";

function Navbar() {
  const { t } = useTranslation();

  return (
    <header className={styles.navbar}>
      <div className={styles.container}>

        {/* Brand and Logo */}
        <Link to="/" className={styles.brand}>
          <img
            src="/images/logo.png"
            alt="CashPilot Logo"
            className={styles.logo}
          />
          <span>CashPilot</span>
        </Link>

        {/* Navigation Links */}
        <nav className={styles.links}>
          <Link to="/">{t("navigation.home")}</Link>
          <a href="#features">{t("navigation.features")}</a>
          <a href="#about">{t("navigation.about")}</a>
        </nav>

        {/* Language and Authentication */}
        <div className={styles.actions}>
          <LanguageSelector />

          <Link to="/login" className={styles.loginButton}>
            {t("navigation.login")}
          </Link>

          <Link to="/register" className={styles.registerButton}>
            {t("navigation.getStarted")}
          </Link>
        </div>

      </div>
    </header>
  );
}

export default Navbar;