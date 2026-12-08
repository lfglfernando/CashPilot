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
      setError("The report could not be exported. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  return (
    <div className={styles.exporter}>
      <div className={styles.controls}>
        <label className={styles.monthField} htmlFor="report-month">
          <span>Report month</span>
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
            disabled={!hasData || exporting !== null}
          >
            {exporting === "csv" ? "Exporting…" : "Export CSV"}
          </button>
          <button
            type="button"
            className={styles.secondary}
            onClick={() => handleExport("pdf")}
            disabled={!hasData || exporting !== null}
          >
            {exporting === "pdf" ? "Exporting…" : "Export PDF"}
          </button>
        </div>
      </div>

      <p className={styles.status} role="status" aria-live="polite">
        {isLoading && "Loading transactions…"}
        {isError && "Couldn't load your transactions. Try refreshing the page."}
        {!isLoading && !isError && !validMonth && "Choose a month to export."}
        {!isLoading && !isError && validMonth && !hasData &&
          "No transactions for this month."}
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export default ExportReportButton;
