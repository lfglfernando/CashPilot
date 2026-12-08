import { normalizeAmount } from "../i18n/format";

export function validateAmount(value: string, isSellingPrice: boolean): string | undefined {
  value = normalizeAmount(value);
  if (!value.trim()) return "errors.amountRequired";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "errors.amount";
  if (isSellingPrice && amount <= 0) return "errors.sellingPositive";
  if (!isSellingPrice && amount < 0) return "errors.costNegative";
  if (amount > 1_000_000_000) return "errors.amountMax";
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(value)) {
    return "errors.decimals";
  }
}
