import { useTranslation } from "react-i18next";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

import styles from "./FinancialCharts.module.scss";
import type { MonthlyProfitLoss } from "../../services/dashboardService";
import { currentLocale } from "../../i18n/format";
import { formatMoney } from "../../utils/currency";

interface FinancialChartsProps {
  data?: MonthlyProfitLoss[];
  loading?: boolean;
}

function FinancialCharts({
  data = [],
  loading = false,
}: FinancialChartsProps) {
  const { t, i18n } = useTranslation();
  const locale = currentLocale(i18n.resolvedLanguage);
  const financialData = data.map((item) => ({
    month: new Date(2000, item.month - 1).toLocaleString(locale, {
      month: "short",
    }),
    income: item.revenue,
    expenses: item.expenses,
  }));

  /*Handling empty transactions */
  const hasFinancialData = financialData.some(
  (item) => item.income !== 0 || item.expenses !== 0
);
  return (
    <div className={styles.chartContainer}>
      <div className={styles.chartHeader}>
        <div>
          <h3>{t("charts.title")}</h3>
          <p>{t("charts.intro")}</p>
        </div>
      </div>

      <div className={styles.chart}>
        {loading ? (
          <div className={styles.chartEmpty}>
            <h3>{t("charts.loading")}</h3>
            <p>{t("charts.wait")}</p>
          </div>
        ) : hasFinancialData ? (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={financialData}
              margin={{ top: 10, right: 20, left: 10, bottom: 5 }}
            >
              <CartesianGrid strokeDasharray="3 3" vertical={false} />

              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
              />

              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={(value) =>
                  new Intl.NumberFormat(locale, { notation: "compact", style: "currency", currency: "USD" }).format(Number(value))
                }
              />

              <Tooltip
                formatter={(value) =>
                  formatMoney(Number(value), "USD", locale)
                }
              />

              <Legend />

              <Bar
                dataKey="income"
                name={t("common.income")}
                fill="#2563eb"
                radius={[5, 5, 0, 0]}
              />

              <Bar
                dataKey="expenses"
                name={t("common.expenses")}
                fill="#ea580c"
                radius={[5, 5, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        ) : (
          <div className={styles.chartEmpty}>
            <div>📊</div>
            <h3>{t("charts.empty")}</h3>
            <p>
              {t("charts.emptyIntro")}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default FinancialCharts;
