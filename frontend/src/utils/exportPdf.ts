import i18n from "../i18n";
import { currentLocale, formatReportDate } from "../i18n/format";
import { REPORT_CURRENCY, formatMoney } from "./currency";
import { downloadBlob } from "./download";
import type { MonthlyReport } from "./monthlyReport";

function monthLabel(month: string, locale: string): string {
  const [year, monthNumber] = month.split("-").map(Number);
  return new Date(year, monthNumber - 1, 1).toLocaleDateString(locale, {
    month: "long",
    year: "numeric",
  });
}

// finds where the last table ended so the next one starts below it
// (jspdf-autotable adds lastAutoTable but TypeScript doesn't know about it)
function nextTableY(doc: object, gap = 10): number {
  const last = (doc as { lastAutoTable?: { finalY?: number } }).lastAutoTable;
  return (last?.finalY ?? 36) + gap;
}

export async function exportReportPdf(report: MonthlyReport): Promise<void> {
  const language = i18n.resolvedLanguage ?? "en";
  const translate = i18n.getFixedT(language);
  const locale = currentLocale(language);
  // Standard PDF fonts do not contain narrow no-break spaces emitted by Intl.
  const money = (value: number) => formatMoney(value, REPORT_CURRENCY, locale).replace(/[\u00a0\u202f]/g, " ");
  // jsPDF is big so it only loads when you click Export PDF
  const [{ jsPDF }, { autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);

  const doc = new jsPDF();
  const margin = 14;
  const blue: [number, number, number] = [30, 64, 175];

  doc.setFontSize(18);
  doc.setTextColor(23, 37, 84);
  doc.text(translate("reports.title"), margin, 20);

  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`${monthLabel(report.month, locale)}  |  ${translate("reports.currency")}: ${REPORT_CURRENCY}`, margin, 28);

  autoTable(doc, {
    startY: 36,
    head: [[translate("reports.summary"), translate("reports.amount")]],
    body: [
      [translate("reports.income"), money(report.totalIncome)],
      [translate("common.totalExpenses"), money(report.totalExpenses)],
      [translate("common.netProfit"), money(report.netProfit)],
    ],
    theme: "grid",
    headStyles: { fillColor: blue },
    columnStyles: { 1: { halign: "right" } },
    didParseCell: (data) => {
      if (data.section === "body" && data.row.index === 2) {
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  autoTable(doc, {
    startY: nextTableY(doc),
    head: [[translate("reports.date"), translate("reports.type"), translate("reports.category"), translate("reports.description"), translate("reports.amount")]],
    body:
      report.transactions.length > 0
        ? report.transactions.map((t) => [
            formatReportDate(t.time, locale),
            t.type === "Income" ? translate("common.income") : translate("common.expenses"),
            t.category ?? "",
            t.description,
            money(t.amount),
          ])
        : [[{ content: translate("reports.empty"), colSpan: 5 }]],
    theme: "striped",
    headStyles: { fillColor: blue },
    columnStyles: { 4: { halign: "right" } },
  });

  const pageCount = doc.getNumberOfPages();
  const generated = new Date().toLocaleDateString(locale);
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);
    doc.text(
      translate("reports.generated", { date: generated, page, total: pageCount }),
      margin,
      doc.internal.pageSize.getHeight() - 8,
    );
  }

  downloadBlob(doc.output("blob"), `cashpilot-report-${report.month}.pdf`);
}
