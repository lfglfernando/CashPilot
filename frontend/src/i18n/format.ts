import i18n from "./index";

const locales: Record<string, string> = {
  en: "en-US",
  es: "es-ES",
  fr: "fr-FR",
  pt: "pt-BR",
};

export function currentLocale(language = i18n.resolvedLanguage ?? "en"): string {
  return locales[language] ?? locales.en;
}

export function formatPercent(value: number, locale = currentLocale()): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value / 100);
}

// Accept a decimal point or comma, without interpreting grouping separators.
export function normalizeAmount(value: string): string {
  return value.trim().replace(",", ".");
}

// Parse date-only values as local calendar dates, avoiding a timezone day shift.
export function formatReportDate(value: string, locale = currentLocale()): string {
  const [year, month, day] = value.slice(0, 10).split("-").map(Number);
  return new Intl.DateTimeFormat(locale).format(new Date(year, month - 1, day));
}
