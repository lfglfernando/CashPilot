import { Fragment, type MouseEvent } from "react";
import API_BASE_URL from "../../services/api";
// import { useTransactionCategories, type TransactionCategory } from "../../utils/useTransactionCategories";
import { useTransaction, type Transaction } from "../../utils/useTransaction";
import styles from "./TransactionList.module.scss";
import TransactionForm from "./TransactionForm";

interface TransactionListProps { }

function TransactionList({ }: TransactionListProps) {
    const { transactions } = useTransaction();
    // const { categories } = useTransactionCategories();
    const token =
        localStorage.getItem("cashPilotToken") ||
        sessionStorage.getItem("cashPilotToken");

    // function findCategoryById(id: number): string {
    //     const category = categories?.find((cat: TransactionCategory) => cat.id == id);
    //     console.log(category);
    //     return category.category;
    // }

    function toggleEditForm(e: MouseEvent, id: string) {
        e.preventDefault();

        const row = document.getElementById(id);
        row?.toggleAttribute("hidden");
    }

    function deleteTransaction(e: MouseEvent, id: number | null) {
        e.preventDefault();
        if (!id){
            console.log("Error! This transaction has no id!");
            return;
        }

        const url = `${API_BASE_URL}/transaction/${id}`;

        fetch(url, {
            method: "DELETE",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        window.location.reload();
    }

    return (
        <div className={styles.card}>
            <h2>Transactions</h2>
            <table className={styles.list}>
                <thead>
                    <tr>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Type</th>
                        {/* <th>Category</th> */}
                        <th>Description</th>
                        <th>Amount</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions?.sort((a: Transaction, b: Transaction) => new Date(b.time).valueOf() - new Date(a.time).valueOf()).map((t: Transaction) => <Fragment key={t.id}>
                        <tr>
                            <td>{new Date(t.time).toLocaleDateString()}</td>
                            <td>{new Date(t.time).toLocaleTimeString()}</td>
                            <td>{t.type}</td>
                            {/* <td>{findCategoryById(t.categoryId)}</td> */}
                            <td>{t.description}</td>
                            <td>{t.amount.toFixed(2)}</td>
                            <td><button className={styles.editButton} onClick={(e) => toggleEditForm(e, `${t.id}-form`)}>Edit</button></td>
                            <td><button className={styles.deleteButton} onClick={(e) => deleteTransaction(e, t.id)}>Delete</button></td>
                        </tr>
                        <tr id={`${t.id}-form`} hidden>
                            <td colSpan={7}>
                                <TransactionForm
                                    action="PUT"
                                    actionUrl={`/transaction/${t.id}`}
                                    transaction={t}
                                    headerText="Edit Transaction"
                                    buttonText="Save Changes"
                                />
                            </td>
                        </tr>
                    </Fragment>)}
                </tbody>
            </table>
        </div>
    );
}

export default TransactionList;
