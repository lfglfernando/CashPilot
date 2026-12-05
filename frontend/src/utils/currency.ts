import { currentLocale } from "../i18n/format";

// Changing the display language never converts amounts to another currency.
export type ReportCurrency = "USD" | "GHS";

export const REPORT_CURRENCY: ReportCurrency = "USD";

export function formatMoney(
  amount: number,
  currency: ReportCurrency = REPORT_CURRENCY,
  locale = currentLocale(),
): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
  }).format(amount);
}
