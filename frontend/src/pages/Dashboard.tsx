import { useTranslation } from "react-i18next";
import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import FinancialCharts from "../components/dashboard/FinancialCharts";
import ExportReportButton from "../components/dashboard/ExportReportButton";

import styles from "./Dashboard.module.scss";

import { currentLocale, formatPercent } from "../i18n/format";
import { formatMoney } from "../utils/currency";

import {
  getDashboardSummary,
  getMonthlyProfitLoss,
  type DashboardSummary,
  type MonthlyProfitLoss,
} from "../services/dashboardService";

function Dashboard() {
  const { t, i18n } = useTranslation();
  const locale = currentLocale(i18n.resolvedLanguage);

  const today = new Date();
  const [searchParams, setSearchParams] = useSearchParams();//Enabling the browser url to include the selected month and year

  // Available reporting years
  const yearOptions = Array.from(
    { length: 6 },
    (_, index) => today.getFullYear() - index
  );

  // Read and validate the reporting period from the URL
  const requestedYear = Number(searchParams.get("year"));
  const requestedMonth = Number(searchParams.get("month"));

  const selectedYear = yearOptions.includes(requestedYear)
    ? requestedYear
    : today.getFullYear();

  const selectedMonth =
    Number.isInteger(requestedMonth) &&
    requestedMonth >= 1 &&
    requestedMonth <= 12
      ? requestedMonth
      : today.getMonth() + 1;

  // Dashboard data and loading states
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyProfitLoss[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  // Keep the URL synchronized with the selected reporting period
  useEffect(() => {
    if (
      searchParams.get("year") !== String(selectedYear) ||
      searchParams.get("month") !== String(selectedMonth)
    ) {
      const nextParams = new URLSearchParams(searchParams);

      nextParams.set("year", String(selectedYear));
      nextParams.set("month", String(selectedMonth));

      setSearchParams(nextParams, { replace: true });
    }
  }, [searchParams, selectedYear, selectedMonth, setSearchParams]);

  // Fetch dashboard data whenever the reporting period changes
  useEffect(() => {
    let cancelled = false;

    async function fetchDashboardData() {
      try {
        setLoading(true);
        setError(null);
        setSummary(null);
        setMonthlyData([]);

        const [summaryData, profitLossData] = await Promise.all([
          getDashboardSummary(selectedYear, selectedMonth),
          getMonthlyProfitLoss(selectedYear),
        ]);

        if (!cancelled) {
          setSummary(summaryData);
          setMonthlyData(profitLossData);
        }
      } catch {
        if (!cancelled) {
          setError("errors.dashboard");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    fetchDashboardData();

    return () => {
      cancelled = true;
    };
  }, [selectedYear, selectedMonth, retryCount]);

  // Currency formatting
  const formatCurrency = (amount: number) =>
    formatMoney(amount, "USD", locale);

  // Selected month's profit and loss data
  const selectedMonthData = monthlyData.find(
    (item) => item.month === selectedMonth
  );

  const monthlyRevenue = selectedMonthData?.revenue ?? 0;
  const monthlyExpenses = selectedMonthData?.expenses ?? 0;
  const monthlyProfit = selectedMonthData?.netProfit ?? 0;

  const monthlyProfitMargin =
    monthlyRevenue > 0
      ? (monthlyProfit / monthlyRevenue) * 100
      : 0;

  // Check whether the selected month contains financial activity
  const hasSelectedMonthTransactions =
    monthlyRevenue !== 0 || monthlyExpenses !== 0;

  // Localized month options
  const monthOptions = Array.from({ length: 12 }, (_, index) => ({
    value: index + 1,
    label: new Date(2000, index).toLocaleString(locale, {
      month: "long",
    }),
  }));

  return (
    <div className={styles.layout}>
      <DashboardSidebar />

      <main className={styles.dashboard}>
        {/* Dashboard Header */}
        <header className={styles.header}>
          <div>
            <h1>{t("dashboard.title")}</h1>
            <p>{t("dashboard.intro")}</p>
          </div>

          {/* Reporting Period Filters */}
          <div className={styles.filters}>
            <div className={styles.filterGroup}>
              <label htmlFor="monthFilter">
                {t("common.month")}
              </label>

              <select
                id="monthFilter"
                className={styles.filterSelect}
                value={selectedMonth}
                onChange={(event) => {
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.set("month", event.target.value);
                  setSearchParams(nextParams);
                }}
              >
                {monthOptions.map((month) => (
                  <option key={month.value} value={month.value}>
                    {month.label}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.filterGroup}>
              <label htmlFor="yearFilter">
                {t("common.year")}
              </label>

              <select
                id="yearFilter"
                className={styles.filterSelect}
                value={selectedYear}
                onChange={(event) => {
                  const nextParams = new URLSearchParams(searchParams);
                  nextParams.set("year", event.target.value);
                  setSearchParams(nextParams);
                }}
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        {/* Error Handler */}
        {error && (
          <div className={styles.errorMessage} role="alert">
            <p>{t(error)}</p>

            <button
              type="button"
              className={styles.retryButton}
              onClick={() => setRetryCount((count) => count + 1)}
              disabled={loading}
            >
              {t("common.retry")}
            </button>
          </div>
        )}

        {/* Financial Summary Cards */}
        <section className={styles.summary}>
          {/* Total Revenue */}
          <div className={`${styles.card} ${styles.revenue}`}>
            <div className={styles.icon}>↗</div>
            <div className={styles.label}>
              {t("dashboard.revenue")}
            </div>

            <h2 className={styles.amount}>
              {loading
                ? t("common.loading")
                : formatCurrency(summary?.totalRevenue ?? 0)}
            </h2>

            <p>{t("dashboard.received")}</p>
          </div>

          {/* Total Expenses */}
          <div className={`${styles.card} ${styles.expense}`}>
            <div className={styles.icon}>↙</div>
            <div className={styles.label}>
              {t("common.totalExpenses")}
            </div>

            <h2 className={styles.amount}>
              {loading
                ? t("common.loading")
                : formatCurrency(summary?.totalExpenses ?? 0)}
            </h2>

            <p>{t("dashboard.spent")}</p>
          </div>

          {/* Net Profit or Loss */}
          <div
            className={`${styles.card} ${
              (summary?.netProfit ?? 0) > 0
                ? styles.profit
                : (summary?.netProfit ?? 0) < 0
                  ? styles.loss
                  : styles.neutral
            }`}
          >
            <div className={styles.icon}>
              {(summary?.netProfit ?? 0) < 0 ? "−" : "$"}
            </div>

            <div className={styles.label}>
              {(summary?.netProfit ?? 0) < 0
                ? t("common.netLoss")
                : t("common.netProfit")}
            </div>

            <h2 className={styles.amount}>
              {loading
                ? t("common.loading")
                : formatCurrency(summary?.netProfit ?? 0)}
            </h2>

            <p>
              {(summary?.netProfit ?? 0) < 0
                ? t("dashboard.lossHint")
                : t("dashboard.profitHint")}
            </p>
          </div>

          {/* Profit Margin */}
          <div className={`${styles.card} ${styles.margin}`}>
            <div className={styles.icon}>%</div>
            <div className={styles.label}>
              {t("common.margin")}
            </div>

            <h2 className={styles.amount}>
              {loading
                ? t("common.loading")
                : formatPercent(summary?.profitMargin ?? 0, locale)}
            </h2>

            <p>{t("dashboard.marginHint")}</p>
          </div>
        </section>

        {/* Monthly Income and Expenses Chart */}
        <section className={styles.section}>
          <FinancialCharts
            data={monthlyData}
            loading={loading}
          />
        </section>

        {/* Monthly Profit and Loss */}
        <section className={styles.section}>
          <div className={styles.header}>
            <div>
              <h2>{t("dashboard.monthly")}</h2>
              <p>{t("dashboard.monthlyIntro")}</p>
            </div>

            <span className={styles.period}>
              {new Date(2000, selectedMonth - 1).toLocaleString(locale, {
                month: "long",
              })}{" "}
              {selectedYear}
            </span>
          </div>

          {/* Profit and Loss Table */}
          {loading ? (
            <p>{t("dashboard.loadingSummary")}</p>
          ) : hasSelectedMonthTransactions ? (
            <div className={styles.table}>
              <div className={`${styles.row} ${styles.heading}`}>
                <span>{t("dashboard.summary")}</span>
                <span>{t("dashboard.amount")}</span>
              </div>

              <div className={styles.row}>
                <span>{t("dashboard.revenueLabel")}</span>
                <strong>{formatCurrency(monthlyRevenue)}</strong>
              </div>

              <div className={styles.row}>
                <span>{t("common.expenses")}</span>
                <strong>{formatCurrency(monthlyExpenses)}</strong>
              </div>

              <div
                className={`${styles.row} ${
                  monthlyProfit < 0
                    ? styles.totalLoss
                    : styles.total
                }`}
              >
                <span>
                  {monthlyProfit < 0
                    ? t("common.netLoss")
                    : t("common.netProfit")}
                </span>

                <strong>{formatCurrency(monthlyProfit)}</strong>
              </div>

              <div className={styles.row}>
                <span>{t("common.margin")}</span>
                <strong>
                  {formatPercent(monthlyProfitMargin, locale)}
                </strong>
              </div>
            </div>
          ) : (
            <div className={styles.empty}>
              <div className={styles.icon}>📊</div>
              <h3>{t("dashboard.empty")}</h3>
              <p>{t("dashboard.emptyIntro")}</p>
            </div>
          )}

          <ExportReportButton />
        </section>
      </main>
    </div>
  );
}

export default Dashboard;