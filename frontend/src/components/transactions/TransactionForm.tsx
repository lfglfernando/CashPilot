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
    const [amount, setAmount] = useState(defAmount);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const token =
        localStorage.getItem("cashPilotToken") ||
        sessionStorage.getItem("cashPilotToken");

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (saving) return;
        setError("");
        if (!time || !transCat || !Number.isFinite(amount) || amount < 0) {
            setError("Enter a date, category, and valid non-negative amount.");
            return;
        }

        const fullUrl: string = `${API_BASE_URL}${actionUrl}`;
        const data: Transaction = {
            id: transaction ? transaction.id : null,
            time: time,
            type: transType,
            categoryId: transCat,
            description: description,
            amount: amount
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
            if (!response.ok) throw new Error("Unable to save the transaction. Please try again.");
            window.location.reload();
        } catch {
            setError("Unable to save the transaction. Please try again.");
        } finally {
            setSaving(false);
        }
    }

    return (
        <form onSubmit={handleSubmit} className={styles.form}>
            <h2>{headerText}</h2>
            <label>Date and Time
                <input name="time" type="datetime-local" defaultValue={defTime} onChange={(e) => setTime(e.target.value)}></input>
            </label>
            <label>Transaction Type
                <select name="type" defaultValue={defTransType} onChange={(e) => setTransType(e.target.value)}>
                    <option>Income</option>
                    <option>Expense</option>
                </select>
            </label>
            <label>Category
                <select name="category" required defaultValue={defTransCat || ""} onChange={(e) => setTransCat(Number(e.target.value))}>
                    <option value="" disabled>Select a category</option>
                    {categories?.map((category: TransactionCategory) => <option key={category.id} value={category.id}>{category.category}</option>)}
                </select>
            </label>
            <label>Description
                <input name="description" type="text" defaultValue={defDescription} onChange={(e) => setDescription(e.target.value)}></input>
            </label>
            <label>Amount
                <input name="amount" type="number" step="0.01" min="0" defaultValue={defAmount} onChange={(e) => setAmount(parseFloat(e.target.value))}></input>
            </label>
            {error && <p role="alert">{error}</p>}
            <button disabled={saving}>{saving ? "Saving..." : buttonText}</button>
        </form>
    );
}

export default TransactionForm;
