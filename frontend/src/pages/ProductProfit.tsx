import { useTranslation } from "react-i18next";
import { useEffect, useRef, useState, type FormEvent } from "react";
import DashboardPage from "../components/dashboard/DashboardPage";
import {
  calculateProductProfit,
  checkCalculatorSession,
  ProfitCalculationError,
  type ProfitErrors,
  type ProfitResult,
} from "../api/productProfit";
import { validateAmount } from "../utils/validateAmount";
import styles from "./ProductProfit.module.scss";
import { currentLocale, formatPercent, normalizeAmount } from "../i18n/format";
import { formatMoney } from "../utils/currency";

function ProductProfit() {
  const { t, i18n } = useTranslation();
  const locale = currentLocale(i18n.resolvedLanguage);
  const money = (value: number) => formatMoney(value, "USD", locale);
  const [sellingPrice, setSellingPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [errors, setErrors] = useState<ProfitErrors>({});
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<ProfitResult | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionError, setSessionError] = useState("");
  const sellingPriceInput = useRef<HTMLInputElement>(null);
  const costPriceInput = useRef<HTMLInputElement>(null);
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    checkCalculatorSession(controller.signal)
      .then(() => { if (!controller.signal.aborted) setSessionReady(true); })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setSessionError(error instanceof ProfitCalculationError
            ? error.message : "errors.sessionCheck");
        }
      })
      .finally(() => { if (!controller.signal.aborted) setCheckingSession(false); });
    return () => controller.abort();
  }, []);

  function updateAmount(field: "sellingPrice" | "costPrice", value: string) {
    if (field === "sellingPrice") setSellingPrice(value);
    else setCostPrice(value);
    setErrors((previous) => ({ ...previous, [field]: undefined }));
    setErrorMessage("");
    setResult(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCalculating || !sessionReady) return;

    const nextErrors = {
      sellingPrice: validateAmount(sellingPrice, true),
      costPrice: validateAmount(costPrice, false),
    };
    setErrors(nextErrors);
    setErrorMessage("");
    setResult(null);
    if (nextErrors.sellingPrice || nextErrors.costPrice) {
      (nextErrors.sellingPrice ? sellingPriceInput : costPriceInput).current?.focus();
      return;
    }

    const controller = new AbortController();
    request.current = controller;
    setIsCalculating(true);
    try {
      const calculation = await calculateProductProfit(
        { sellingPrice: Number(normalizeAmount(sellingPrice)), costPrice: Number(normalizeAmount(costPrice)) },
        controller.signal,
      );
      if (!controller.signal.aborted) setResult(calculation);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error instanceof ProfitCalculationError) {
        if (error.status === 401) {
          setSessionReady(false);
          setSessionError(error.message);
          return;
        }
        setErrors(error.fieldErrors);
        setErrorMessage(error.message);
      } else {
        setErrorMessage("errors.calculatorNetwork");
      }
    } finally {
      if (!controller.signal.aborted) setIsCalculating(false);
    }
  }

  function reset() {
    setSellingPrice("");
    setCostPrice("");
    setErrors({});
    setErrorMessage("");
    setResult(null);
    sellingPriceInput.current?.focus();
  }

  const outcome = result
    ? result.profitPerUnit > 0 ? "profit" : result.profitPerUnit < 0 ? "loss" : "breakEven"
    : null;

  return (
    <DashboardPage
      title={t("calculator.title")}
      description={t("calculator.intro")}
      className={styles.page}
      error={sessionError ? t(sessionError) : ""}
      action={!sessionReady ? { label: t("navigation.login"), to: "/login" } : undefined}
    >
      {checkingSession && <p role="status">{t("calculator.loading")}</p>}
      {sessionReady && (
        <>
        <div className={styles.columns}>
          <section className={styles.panel} aria-labelledby="product-details-title">
            <h2 id="product-details-title">{t("calculator.details")}</h2>
            <p className={styles.description}>{t("calculator.detailsIntro")}</p>
            <form onSubmit={handleSubmit} noValidate aria-busy={isCalculating}>
              <div className={styles.field}>
                <label htmlFor="selling-price">{t("calculator.selling")}</label>
                <input
                  ref={sellingPriceInput}
                  id="selling-price"
                  name="sellingPrice"
                  type="text"
                  inputMode="decimal"
                  placeholder={t("calculator.sellingExample")}
                  required
                  value={sellingPrice}
                  onChange={(event) => updateAmount("sellingPrice", event.target.value)}
                  disabled={isCalculating}
                  aria-invalid={Boolean(errors.sellingPrice)}
                  aria-describedby={errors.sellingPrice ? "selling-price-error" : undefined}
                />
                {errors.sellingPrice && <p id="selling-price-error" className={styles.fieldError}>{t(errors.sellingPrice)}</p>}
              </div>
              <div className={styles.field}>
                <label htmlFor="cost-price">{t("calculator.cost")}</label>
                <input
                  ref={costPriceInput}
                  id="cost-price"
                  name="costPrice"
                  type="text"
                  inputMode="decimal"
                  placeholder={t("calculator.costExample")}
                  required
                  value={costPrice}
                  onChange={(event) => updateAmount("costPrice", event.target.value)}
                  disabled={isCalculating}
                  aria-invalid={Boolean(errors.costPrice)}
                  aria-describedby={errors.costPrice ? "cost-price-hint cost-price-error" : "cost-price-hint"}
                />
                <p id="cost-price-hint" className={styles.hint}>{t("calculator.costHint")}</p>
                {errors.costPrice && <p id="cost-price-error" className={styles.fieldError}>{t(errors.costPrice)}</p>}
              </div>
              {errorMessage && <p className={styles.requestError} role="alert">{t(errorMessage)}</p>}
              <div className={styles.actions}>
                <button className={styles.calculate} type="submit" disabled={isCalculating}>
                  {isCalculating ? t("calculator.calculating") : t("calculator.calculate")}
                </button>
                <button className={styles.reset} type="button" onClick={reset} disabled={isCalculating}>{t("calculator.reset")}</button>
              </div>
            </form>
          </section>

          <section className={styles.panel} aria-labelledby="profit-results-title">
            <h2 id="profit-results-title">{t("calculator.results")}</h2>
            <div aria-live="polite" aria-atomic="true" aria-busy={isCalculating}>
              {result && outcome ? (
                <div className={`${styles.results} ${styles[outcome]}`}>
                  <p className={styles.outcome}>
                    {outcome === "profit" ? t("calculator.profitable") : outcome === "loss" ? t("calculator.loss") : t("calculator.breakEven")}
                  </p>
                  <dl className={styles.metrics}>
                    <div><dt>{t("calculator.unitProfit")}</dt><dd>{money(result.profitPerUnit)}</dd></div>
                    <div><dt>{t("calculator.margin")}</dt><dd>{formatPercent(result.profitMarginPercent, locale)}</dd></div>
                  </dl>
                  <p className={styles.explanation}>
                    {outcome === "profit"
                      ? t("calculator.profitExplanation", { amount: money(result.profitPerUnit) })
                      : outcome === "loss"
                        ? t("calculator.lossExplanation", { amount: money(Math.abs(result.profitPerUnit)) })
                        : t("calculator.breakEvenExplanation")}
                  </p>
                  <p className={styles.basedOn}>
                    {t("calculator.basedOn", { price: money(result.sellingPrice), cost: money(result.costPrice) })}
                  </p>
                </div>
              ) : (
                <div className={styles.empty}>
                  <span aria-hidden="true">%</span>
                  <h3>{isCalculating ? t("calculator.calculatingResult") : t("calculator.empty")}</h3>
                  <p>{t("calculator.emptyIntro")}</p>
                </div>
              )}
            </div>
          </section>
        </div>

        <section className={styles.formulas} aria-labelledby="profit-formulas-title">
          <h2 id="profit-formulas-title">{t("calculator.how")}</h2>
          <p>{t("calculator.profitFormula")}</p>
          <p>{t("calculator.marginFormula")}</p>
          <p className={styles.hint}>{t("calculator.marginHint")}</p>
        </section>
        </>
      )}
    </DashboardPage>
  );
}

export default ProductProfit;
