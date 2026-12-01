import i18n from "../i18n";
import { REPORT_CURRENCY } from "./currency";
import { downloadBlob } from "./download";
import type { MonthlyReport } from "./monthlyReport";

// Excel runs text that starts with these characters as a formula, so we
// put a ' in front of it. Only for typed text, not amounts (-498.20 starts with "-").
const FORMULA_START = /^[=+\-@\t\r]/;

function safeText(value: string): string {
  return FORMULA_START.test(value) ? `'${value}` : value;
}

// puts quotes around a field if it has a comma, quote or new line in it
function escapeField(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

const money = (amount: number) => amount.toFixed(2);

export function buildReportCsv(report: MonthlyReport): string {
  const translate = i18n.getFixedT(i18n.resolvedLanguage ?? "en");
  const rows: string[][] = [
    [translate("reports.title")],
    [translate("common.month"), report.month],
    [translate("reports.currency"), REPORT_CURRENCY],
    [],
    [translate("reports.summary")],
    [translate("reports.income"), money(report.totalIncome)],
    [translate("common.totalExpenses"), money(report.totalExpenses)],
    [translate("common.netProfit"), money(report.netProfit)],
    [],
    [translate("reports.transactions")],
    [translate("reports.date"), translate("reports.type"), translate("reports.category"), translate("reports.description"), translate("reports.amount")],
    ...report.transactions.map((t) => [
      t.time.slice(0, 10),
      t.type === "Income" ? translate("common.income") : translate("common.expenses"),
      safeText(t.category ?? ""),
      safeText(t.description),
      money(t.amount),
    ]),
  ];

  // the first character is a BOM so Excel reads special characters right
  return (
    "﻿" +
    rows.map((row) => row.map(escapeField).join(",")).join("\r\n") +
    "\r\n"
  );
}

export function exportReportCsv(report: MonthlyReport): void {
  const blob = new Blob([buildReportCsv(report)], {
    type: "text/csv;charset=utf-8",
  });
  downloadBlob(blob, `cashpilot-report-${report.month}.csv`);
}
