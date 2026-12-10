import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import styles from "./Home.module.scss";

function Home() {
  const { t } = useTranslation();

  return (
    <main className={styles.home}>
      {/* Hero Section */}
      <section className={styles.hero}>
        {/* Background Video */}
        <video
          className={styles.heroVideo}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden="true"
          preload="metadata"
        >
          <source
            src="/images/Cashpilot-video.mp4"
            type="video/mp4"
          />
        </video>

        {/* Dark Overlay */}
        <div className={styles.heroOverlay}></div>

        {/* Hero Content */}
        <div className={styles.content}>
          <h1>{t("home.title")}</h1>

          <p>{t("home.intro")}</p>

          <div className={styles.buttons}>
            <Link to="/register" className={styles.primary}>
              {t("home.create")}
            </Link>

            <a href="#features" className={styles.secondary}>
              {t("home.explore")}
            </a>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className={styles.features} id="features">
        <h2 className={styles.heading}>
          {t("home.features")}
        </h2>

        <p className={styles.description}>
          {t("home.featuresIntro")}
        </p>

        <div className={styles.grid}>
          <div className={styles.card}>
            <h3>{t("home.income")}</h3>
            <p>{t("home.incomeIntro")}</p>
          </div>

          <div className={styles.card}>
            <h3>{t("home.expenses")}</h3>
            <p>{t("home.expensesIntro")}</p>
          </div>

          <div className={styles.card}>
            <h3>{t("home.profit")}</h3>
            <p>{t("home.profitIntro")}</p>
          </div>

          <div className={styles.card}>
            <h3>{t("home.calculators")}</h3>
            <p>{t("home.calculatorsIntro")}</p>
          </div>
        </div>
      </section>

      {/* About Section */}
      <section className={styles.about} id="about">
        <div className={styles.content}>
          <h2 className={styles.heading}>
            {t("home.about")}
          </h2>

          <p>{t("home.aboutIntro")}</p>
        </div>
      </section>

      {/* Call To Action */}
      <section className={styles.cta}>
        <h2>{t("home.ready")}</h2>

        <p>{t("home.readyIntro")}</p>

        <Link to="/register" className={styles.primary}>
          {t("home.start")}
        </Link>
      </section>
    </main>
  );
}

export default Home;