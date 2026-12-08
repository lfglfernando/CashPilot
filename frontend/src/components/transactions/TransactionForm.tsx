import { normalizeAmount } from "../../i18n/format";
import { validateAmount } from "../../utils/validateAmount";
import { getAccessToken } from "../../services/authStorage";
import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import API_BASE_URL from "../../services/api";
import { type Transaction } from "../../utils/useTransaction";
import { useTransactionCategories, type TransactionCategory } from "../../utils/useTransactionCategories";
import styles from "./TransactionForm.module.scss";

interface TransactionFormProps {
    action: string;
    actionUrl: string;
    transaction?: Transaction | null;
    headerText: string;
    buttonText: string;
}

function TransactionForm({
    action,
    actionUrl,
    transaction = null,
    headerText,
    buttonText }: TransactionFormProps
) {
    const { t } = useTranslation();
    const defTime = transaction ? transaction.time : "";
    const defTransType = transaction ? transaction.type : "Expense";
    const defTransCat = transaction ? transaction.categoryId : 0;
    const defDescription = transaction ? transaction.description : "";
    const defAmount = transaction ? transaction.amount : 0;
    const { categories } = useTransactionCategories();
    const [time, setTime] = useState(defTime);
    const [transType, setTransType] = useState(defTransType);
    const [transCat, setTransCat] = useState<number>(defTransCat);
    const [description, setDescription] = useState(defDescription);
    const [amount, setAmount] = useState(String(defAmount));
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const token = getAccessToken();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (saving) return;
        setError("");
        if (!time || !transCat || Boolean(validateAmount(amount, false))) {
            setError("errors.transactionFields");
            return;
        }

        const fullUrl: string = `${API_BASE_URL}${actionUrl}`;
        const data: Transaction = {
            id: transaction ? transaction.id : null,
            time: time,
            type: transType,
            categoryId: transCat,
            description: description,
            amount: Number(normalizeAmount(amount))
        };

        setSaving(true);
        try {
            const response = await fetch(fullUrl, {
                method: action,
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(data)
            });
            if (!response.ok) throw new Error("errors.transactionSave");
            window.location.reload();
        } catch {
            setError("errors.transactionSave");
        } finally {
            setSaving(false);
        }
    }

    return (
        <form noValidate onSubmit={handleSubmit} className={styles.form}>
            <h2>{headerText}</h2>
            <label>{t("transactions.dateTime")}
                <input name="time" type="datetime-local" defaultValue={defTime} onChange={(e) => setTime(e.target.value)}></input>
            </label>
            <label>{t("transactions.type")}
                <select name="type" defaultValue={defTransType} onChange={(e) => setTransType(e.target.value)}>
                    <option value="Income">{t("common.income")}</option>
                    <option value="Expense">{t("common.expenses")}</option>
                </select>
            </label>
            <label>{t("reports.category")}
                <select name="category" required defaultValue={defTransCat || ""} onChange={(e) => setTransCat(Number(e.target.value))}>
                    <option value="" disabled>{t("transactions.selectCategory")}</option>
                    {categories?.map((category: TransactionCategory) => <option key={category.id} value={Number(category.id)}>{category.category}</option>)}
                </select>
            </label>
            <label>{t("reports.description")}
                <input name="description" type="text" defaultValue={defDescription} onChange={(e) => setDescription(e.target.value)}></input>
            </label>
            <label>{t("dashboard.amount")}
                <input name="amount" type="text" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)}></input>
            </label>
            {error && <p role="alert">{t(error)}</p>}
            <button disabled={saving}>{saving ? t("profile.saving") : buttonText}</button>
        </form>
    );
}

export default TransactionForm;
