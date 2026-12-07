import { useState, type SubmitEvent } from "react";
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
    const defCategoryName = category ? category.category : "";
    const [categoryName, setCategoryName] = useState(defCategoryName);
    const token =
        localStorage.getItem("cashPilotToken") ||
        sessionStorage.getItem("cashPilotToken");
    
    async function handleSubmit(e: SubmitEvent) {
        e.preventDefault();

        const fullUrl = `${API_BASE_URL}${actionUrl}`;
        const data: TransactionCategory = {
            id: category ? category.id : null,
            category: categoryName
        };

        fetch(fullUrl, {
            method: action,
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });

        window.location.reload();
    }

    return (
        <form onSubmit={handleSubmit} className={styles.form}>
            <h2>{headerText}</h2>
            <label>Category Name
                <input name="category" type="text" defaultValue={defCategoryName} onChange={(e) => setCategoryName(e.target.value)}></input>
            </label>
            <button>{buttonText}</button>
        </form>
    );
}

export default TransCatForm;