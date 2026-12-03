import { useState, type SubmitEvent } from "react";
import API_BASE_URL from "../services/api";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import useTransactionCategories from "../utils/useTransactionCategories";
import styles from "./Transactions.module.scss";

interface TransactionCategory {
    id: number;
    category: string;
}

function Transactions() {
    const transTypeDefault: string = "Expense";
    const { categories, isError, isLoading } = useTransactionCategories();
    const [time, setTime] = useState("");
    const [transType, setTransType] = useState(transTypeDefault);
    const [transCat, setTransCat] = useState<number>();
    const [desc, setDesc] = useState("");
    const [amount, setAmount] = useState(0.0);

    async function handleSubmitNew(e: SubmitEvent) {
        e.preventDefault();

        const token =
            localStorage.getItem("cashPilotToken") ||
            sessionStorage.getItem("cashPilotToken");

        const url: string = `${API_BASE_URL}/transaction/new`;
        const data: any = {
            time: time,
            type: transType,
            categoryId: transCat,
            description: desc,
            amount: amount
        };

        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(data)
        });
    }

    return (
        <div className={styles.layout}>
            <DashboardSidebar />

            <main className={styles.transactions}>
                <form onSubmit={handleSubmitNew} className={styles.form}>
                    <h2>Record a Transaction</h2>
                    <label>Date and Time
                        <input name="time" type="datetime-local" onChange={(e) => setTime(e.target.value)}></input>
                    </label>
                    <label>Transaction Type
                        <select name="type" defaultValue={transTypeDefault} onChange={(e) => setTransType(e.target.value)}>
                            <option>Income</option>
                            <option>Expense</option>
                        </select>
                    </label>
                    <label>Category
                        <select name="category" onChange={(e) => setTransCat(Number(e.target.value))}>
                            {categories?.map((category: TransactionCategory) => <option key={category.id} value={category.id}>{category.category}</option>)}
                        </select>
                    </label>
                    <label>Description
                        <input name="description" type="text" onChange={(e) => setDesc(e.target.value)}></input>
                    </label>
                    <label>Amount
                        <input name="amount" type="number" step="0.01" min="0" onChange={(e) => setAmount(parseFloat(e.target.value))}></input>
                    </label>
                    <button>Add Transaction</button>
                </form>
            </main>
        </div>
    );
}

export default Transactions;
