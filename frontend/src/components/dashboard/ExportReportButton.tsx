import { useTranslation } from "react-i18next";
import { useState } from "react";
import { exportReportCsv } from "../../utils/exportCsv";
import { exportReportPdf } from "../../utils/exportPdf";
import {
  buildMonthlyReport,
  getAvailableMonths,
  type ReportTransaction,
} from "../../utils/monthlyReport";
import { useTransaction } from "../../utils/useTransaction";
import styles from "./ExportReportButton.module.scss";

const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

function ExportReportButton() {
  const { t } = useTranslation();
  // the user's real transactions from GET /transaction/all
  const { transactions: data, isError, isLoading } = useTransaction();

  // the backend can send nulls, so clean them up before building the report
  const transactions: ReportTransaction[] = Array.isArray(data)
    ? data
        .filter((t) => t.time)
        .map((t) => ({
          id: t.id,
          time: t.time,
          type: t.type,
          category: t.category ?? null,
          description: t.description ?? "",
          amount: t.amount ?? 0,
        }))
    : [];

  const [pickedMonth, setPickedMonth] = useState("");
  const [exporting, setExporting] = useState<"csv" | "pdf" | null>(null);
  const [error, setError] = useState("");

  // default to the newest month with transactions until the user picks one
  const month = pickedMonth || getAvailableMonths(transactions)[0] || "";
  const validMonth = MONTH_PATTERN.test(month);
  const report = validMonth ? buildMonthlyReport(transactions, month) : null;
  const hasData = report !== null && report.transactions.length > 0;

  async function handleExport(format: "csv" | "pdf") {
    if (!report || !hasData || exporting || isLoading || isError) return;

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
              setPickedMonth(event.target.value);
              setError("");
            }}
          />
        </label>

        <div className={styles.buttons}>
          <button
            type="button"
            className={styles.primary}
            onClick={() => handleExport("csv")}
            disabled={isLoading || Boolean(isError) || !hasData || exporting !== null}
          >
            {exporting === "csv" ? t("reports.exporting") : t("reports.csv")}
          </button>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => handleExport("pdf")}
            disabled={isLoading || Boolean(isError) || !hasData || exporting !== null}
          >
            {exporting === "pdf" ? t("reports.exporting") : t("reports.pdf")}
          </button>
        </div>
      </div>

      <p className={styles.status} role="status" aria-live="polite">
        {isLoading && t("transactions.loading")}
        {isError && t("errors.transactionsLoad")}
        {!isLoading && !isError && !validMonth && t("reports.chooseMonth")}
        {!isLoading && !isError && validMonth && !hasData &&
          t("reports.empty")}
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
