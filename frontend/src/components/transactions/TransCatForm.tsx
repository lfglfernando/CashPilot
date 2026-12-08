import { getAccessToken } from "../../services/authStorage";
import { useTranslation } from "react-i18next";
import { useState, type FormEvent } from "react";
import API_BASE_URL from "../../services/api";
import { type TransactionCategory } from "../../utils/useTransactionCategories";
import styles from "./TransactionForm.module.scss";

interface TransCatFormProps {
    action: string;
    actionUrl: string;
    category?: TransactionCategory | null;
    headerText: string;
    buttonText: string;
}

function TransCatForm({
    action,
    actionUrl,
    category = null,
    headerText,
    buttonText }: TransCatFormProps
) {
    const { t } = useTranslation();
    const defCategoryName = category ? category.category : "";
    const [categoryName, setCategoryName] = useState(defCategoryName);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const token = getAccessToken();

    async function handleSubmit(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (saving) return;
        setError("");
        if (!categoryName.trim()) { setError("errors.categoryName"); return; }

        const fullUrl = `${API_BASE_URL}${actionUrl}`;
        const data: TransactionCategory = {
            id: category ? category.id : null,
            category: categoryName.trim()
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

            if (!response.ok) throw new Error("errors.categorySave");
            window.location.reload();
        } catch { setError("errors.categorySave"); }
        finally { setSaving(false); }
    }

    return (
        <form noValidate onSubmit={handleSubmit} className={styles.form}>
            <h2>{headerText}</h2>
            <label>{t("categories.name")}
                <input name="category" type="text" value={categoryName} onChange={(e) => setCategoryName(e.target.value)}></input>
            </label>
            {error && <p role="alert">{t(error)}</p>}
            <button disabled={saving}>{saving ? t("profile.saving") : buttonText}</button>
        </form>
    );
}

export default TransCatForm;
