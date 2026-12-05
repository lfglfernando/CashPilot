import { useTranslation } from "react-i18next";
import { currentLocale, formatPercent, normalizeAmount } from "../i18n/format";
import { validateAmount } from "../utils/validateAmount";
import { useEffect, useRef, useState, type FormEvent } from "react";
import DashboardPage from "../components/dashboard/DashboardPage";
import {
  deleteProduct, getProductToken, loadProducts, ProductsApiError, saveProduct,
  type ProductErrors, type SavedProduct,
} from "../api/products";
import { formatMoney } from "../utils/currency";
import styles from "./CompareProducts.module.scss";


function CompareProducts() {
  const { t, i18n } = useTranslation();
  const locale = currentLocale(i18n.resolvedLanguage);
  const [products, setProducts] = useState<SavedProduct[]>([]);
  const [name, setName] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
  const [costPrice, setCostPrice] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [needsLogin, setNeedsLogin] = useState(!getProductToken());
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<ProductErrors>({});
  const [status, setStatus] = useState<{ key: string; name: string } | null>(null);
  const [reload, setReload] = useState(0);
  const nameInput = useRef<HTMLInputElement>(null);
  const mutation = useRef<AbortController | null>(null);

  useEffect(() => () => mutation.current?.abort(), []);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    loadProducts(controller.signal)
      .then((saved) => {
        if (controller.signal.aborted) return;
        setProducts(saved);
        setLoaded(true);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        if (err instanceof ProductsApiError && err.status === 401) setNeedsLogin(true);
        setError(err instanceof ProductsApiError ? err.message : "errors.productsLoad");
      })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [reload]);

  function clearForm() {
    setEditingId(null);
    setName("");
    setSellingPrice("");
    setCostPrice("");
    setFieldErrors({});
  }

  function showError(err: unknown) {
    if (err instanceof ProductsApiError) {
      setError(err.message);
      setFieldErrors(err.fieldErrors);
      if (err.status === 401) setNeedsLogin(true);
    } else {
      setError("errors.productsNetwork");
    }
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || loading || !loaded) return;
    setError("");
    setStatus(null);
    setFieldErrors({});
    const nextErrors: ProductErrors = {
      name: !name.trim() || name.trim().length > 120 ? "errors.productName" : undefined,
      sellingPrice: validateAmount(sellingPrice, true),
      costPrice: validateAmount(costPrice, false),
    };
    setFieldErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) {
      const invalidId = nextErrors.name ? "product-name" : nextErrors.sellingPrice ? "product-selling-price" : "product-cost-price";
      document.getElementById(invalidId)?.focus();
      return;
    }
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(true);
    try {
      const saved = await saveProduct({ name: name.trim(), sellingPrice: Number(normalizeAmount(sellingPrice)), costPrice: Number(normalizeAmount(costPrice)) }, editingId, controller.signal);
      if (controller.signal.aborted) return;
      setProducts((current) => editingId
        ? current.map((product) => product.id === editingId ? saved : product)
        : [...current, saved]);
      setStatus({ key: editingId ? "products.updated" : "products.saved", name: saved.name });
      clearForm();
      nameInput.current?.focus();
    } catch (err) {
      if (!controller.signal.aborted) showError(err);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  function edit(product: SavedProduct) {
    setEditingId(product.id);
    setName(product.name);
    setSellingPrice(product.sellingPrice.toFixed(2));
    setCostPrice(product.costPrice.toFixed(2));
    setFieldErrors({});
    setError("");
    setStatus(null);
    nameInput.current?.focus();
    nameInput.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }

  async function remove(product: SavedProduct) {
    if (busy || !window.confirm(t("products.confirmDelete", { name: product.name }))) return;
    const controller = new AbortController();
    mutation.current = controller;
    setBusy(true);
    setError("");
    setStatus(null);
    try {
      await deleteProduct(product.id, controller.signal);
      if (controller.signal.aborted) return;
      setProducts((current) => current.filter((item) => item.id !== product.id));
      if (editingId === product.id) clearForm();
      setStatus({ key: "products.deleted", name: product.name });
    } catch (err) {
      if (!controller.signal.aborted) showError(err);
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  const ranked = [...products].sort((a, b) => b.profitMarginPercent - a.profitMarginPercent
    || b.profitPerUnit - a.profitPerUnit || a.name.localeCompare(b.name, locale) || a.id.localeCompare(b.id));
  const highestMargin = ranked[0]?.profitMarginPercent;

  return (
    <DashboardPage
      title={t("products.title")}
      description={t("products.intro")}
      className={styles.page}
      error={error ? t(error) : needsLogin ? t("errors.productsLogin") : ""}
      action={needsLogin ? { label: t("navigation.login"), to: "/login" } : undefined}
    >
        {!needsLogin && !loaded && (loading
          ? <p role="status">{t("products.loading")}</p>
          : <button type="button" onClick={() => setReload((value) => value + 1)}>{t("products.reload")}</button>)}
        {!needsLogin && loaded && (
          <>
            <p className={styles.status} role="status">{status && t(status.key, { name: status.name })}</p>

            <section className={styles.panel} aria-labelledby="product-form-title">
              <h2 id="product-form-title">{editingId ? t("products.editTitle") : t("products.addTitle")}</h2>
              <form onSubmit={handleSave} noValidate aria-busy={busy}>
                <fieldset disabled={busy || loading || !loaded} className={styles.fields}>
                  <legend className={styles.srOnly}>{t("calculator.details")}</legend>
                  <div className={styles.field}>
                    <label htmlFor="product-name">{t("products.name")}</label>
                    <input id="product-name" ref={nameInput} value={name} required maxLength={120}
                      placeholder={t("products.nameExample")} onChange={(event) => { setName(event.target.value); setFieldErrors((previous) => ({ ...previous, name: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.name)} aria-describedby={fieldErrors.name ? "product-name-error" : undefined} />
                    {fieldErrors.name && <p id="product-name-error" className={styles.fieldError}>{t(fieldErrors.name)}</p>}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="product-selling-price">{t("calculator.selling")}</label>
                    <input id="product-selling-price" type="text" inputMode="decimal" value={sellingPrice} required
                      placeholder={t("calculator.sellingExample")}
                      onChange={(event) => { setSellingPrice(event.target.value); setFieldErrors((previous) => ({ ...previous, sellingPrice: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.sellingPrice)} aria-describedby={fieldErrors.sellingPrice ? "product-selling-price-error" : undefined} />
                    {fieldErrors.sellingPrice && <p id="product-selling-price-error" className={styles.fieldError}>{t(fieldErrors.sellingPrice)}</p>}
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="product-cost-price">{t("calculator.cost")}</label>
                    <input id="product-cost-price" type="text" inputMode="decimal" value={costPrice} required
                      placeholder={t("calculator.costExample")}
                      onChange={(event) => { setCostPrice(event.target.value); setFieldErrors((previous) => ({ ...previous, costPrice: undefined })); }}
                      aria-invalid={Boolean(fieldErrors.costPrice)} aria-describedby={fieldErrors.costPrice ? "product-cost-price-error" : undefined} />
                    {fieldErrors.costPrice && <p id="product-cost-price-error" className={styles.fieldError}>{t(fieldErrors.costPrice)}</p>}
                  </div>
                </fieldset>
                <p className={styles.hint}>{t("products.hint")}</p>
                <div className={styles.actions}>
                  <button type="submit" className={styles.primary} disabled={busy || loading || !loaded}>
                    {busy ? t("products.saving") : editingId ? t("products.update") : t("products.save")}
                  </button>
                  {editingId && <button type="button" disabled={busy} onClick={() => { clearForm(); setError(""); }}>{t("products.cancel")}</button>}
                </div>
              </form>
            </section>

            <section className={styles.panel} aria-labelledby="comparison-title" aria-busy={loading || busy}>
              <div className={styles.tableHeader}>
                <div>
                  <h2 id="comparison-title">{t("products.yours", { count: products.length })}</h2>
                  <p className={styles.hint}>{t("products.order")}</p>
                </div>
                <button type="button" disabled={loading || busy} onClick={() => setReload((value) => value + 1)}>{t("products.reload")}</button>
              </div>
              {loading ? <p role="status">{t("products.loading")}</p>
                : !loaded ? <p>{t("errors.productsLoad")}</p>
                  : ranked.length === 0 ? (
                    <div className={styles.empty}>
                      <h3>{t("products.empty")}</h3>
                      <p>{t("products.emptyIntro")}</p>
                    </div>
                  ) : (
                    <>
                      {ranked.length === 1 && <p className={styles.hint}>{t("products.oneMore")}</p>}
                      <div className={styles.tableScroll} role="region" aria-label={t("products.table")} tabIndex={0}>
                        <table>
                          <caption className={styles.srOnly}>{t("products.caption")}</caption>
                          <thead><tr>
                            <th scope="col">{t("products.product")}</th><th scope="col">{t("products.selling")}</th><th scope="col">{t("products.cost")}</th>
                            <th scope="col">{t("calculator.unitProfit")}</th><th scope="col">{t("calculator.margin")}</th><th scope="col">{t("products.actions")}</th>
                          </tr></thead>
                          <tbody>{ranked.map((product) => (
                            <tr key={product.id}>
                              <th scope="row" className={styles.productName}>
                                {product.name}
                                <span className={styles.outcome}>{product.profitPerUnit > 0 ? t("calculator.profitable") : product.profitPerUnit < 0 ? t("calculator.loss") : t("calculator.breakEven")}</span>
                              </th>
                              <td>{formatMoney(product.sellingPrice, "USD", locale)}</td>
                              <td>{formatMoney(product.costPrice, "USD", locale)}</td>
                              <td className={product.profitPerUnit < 0 ? styles.loss : product.profitPerUnit > 0 ? styles.profit : undefined}>{formatMoney(product.profitPerUnit, "USD", locale)}</td>
                              <td className={styles.margin}>
                                {formatPercent(product.profitMarginPercent, locale)}
                                {ranked.length > 1 && highestMargin > 0 && product.profitMarginPercent === highestMargin
                                  && <span className={styles.badge}>{t("products.highest")}</span>}
                              </td>
                              <td><div className={styles.rowActions}>
                                <button type="button" disabled={busy || loading} onClick={() => edit(product)} aria-label={t("products.editName", { name: product.name })}>{t("products.edit")}</button>
                                <button type="button" disabled={busy || loading} className={styles.delete} onClick={() => remove(product)} aria-label={t("products.deleteName", { name: product.name })}>{t("products.delete")}</button>
                              </div></td>
                            </tr>
                          ))}</tbody>
                        </table>
                      </div>
                    </>
                  )}
              <p className={styles.hint}>Margin = (selling price − cost per unit) ÷ selling price × 100. Total profit also depends on how many units you sell.</p>
            </section>
          </>
        )}
    </DashboardPage>
  );
}

export default CompareProducts;
