import { useTranslation } from "react-i18next";
import { useState } from "react";
import { sampleTransactions } from "../../data/sampleTransactions";
import { exportReportCsv } from "../../utils/exportCsv";
import { exportReportPdf } from "../../utils/exportPdf";
import {
  buildMonthlyReport,
  getAvailableMonths,
} from "../../utils/monthlyReport";
import styles from "./ExportReportButton.module.scss";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function ExportReportButton() {
  const { t } = useTranslation();
  // using sample data until the dashboard is connected to the backend
  const transactions = sampleTransactions;
  const [month, setMonth] = useState(
    () => getAvailableMonths(transactions)[0] ?? "",
  );
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);
  const [error, setError] = useState("");

  const validMonth = MONTH_PATTERN.test(month);
  const report = validMonth ? buildMonthlyReport(transactions, month) : null;
  const hasData = report !== null && report.transactions.length > 0;

  async function handleExport(format: "csv" | "pdf") {
    if (!report || !hasData || exporting) return;

    setError("");
    setExporting(format);
    try {
      if (format === "csv") {
        exportReportCsv(report);
      } else {
        await exportReportPdf(report);
      }
    } catch {
      setError("errors.export");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className={styles.exporter}>
      <div className={styles.controls}>
        <label className={styles.monthField} htmlFor="report-month">
          <span>{t("reports.month")}</span>
          <input
            id="report-month"
            type="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value);
              setError("");
            }}
          />
        </label>

        <div className={styles.buttons}>
          <button
            type="button"
            className={styles.primary}
            onClick={() => handleExport("csv")}
            disabled={!hasData || exporting !== null}
          >
            {exporting === "csv" ? t("reports.exporting") : t("reports.csv")}
          </button>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => handleExport("pdf")}
            disabled={!hasData || exporting !== null}
          >
            {exporting === "pdf" ? t("reports.exporting") : t("reports.pdf")}
          </button>
        </div>
      </div>

      <p className={styles.status} role="status" aria-live="polite">
        {!validMonth && t("reports.chooseMonth")}
        {validMonth && !hasData && t("reports.empty")}
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {t(error)}
        </p>
      )}
    </div>
  );
}

export default ExportReportButton;
