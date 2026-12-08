import { currentLocale } from "../../i18n/format";
import { formatMoney } from "../../utils/currency";
import { getAccessToken } from "../../services/authStorage";
import { useTranslation } from "react-i18next";
import { Fragment, useState, type MouseEvent } from "react";
import API_BASE_URL from "../../services/api";
// import { useTransactionCategories, type TransactionCategory } from "../../utils/useTransactionCategories";
import { useTransaction, type Transaction } from "../../utils/useTransaction";
import styles from "./TransactionList.module.scss";
import TransactionForm from "./TransactionForm";

interface TransactionListProps { }

function TransactionList({ }: TransactionListProps) {
    const { t: translate, i18n } = useTranslation();
    const locale = currentLocale(i18n.resolvedLanguage);
    const { transactions, isError, isLoading } = useTransaction();
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState<number | null>(null);
    // const { categories } = useTransactionCategories();
    const token = getAccessToken();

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

    async function deleteTransaction(e: MouseEvent, id: number | null) {
        e.preventDefault();
        if (!id){
            console.log("Error! This transaction has no id!");
            return;
        }

        const url = `${API_BASE_URL}/transaction/${id}`;
        if (deletingId !== null) return;
        setDeletingId(id);
        setError("");
        try {
            const response = await fetch(url, {
                method: "DELETE",
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });
            if (!response.ok) throw new Error("Unable to delete the transaction.");
            window.location.reload();
        } catch {
            setError("errors.transactionDelete");
        } finally {
            setDeletingId(null);
        }
    }

    return (
        <div className={styles.card}>
            <h2>{translate("navigation.transactions")}</h2>
            {isLoading && <p>{translate("transactions.loading")}</p>}
            {(error || isError) && <p role="alert">{translate(error || "errors.transactionsLoad")}</p>}
            <div className={styles.tableScroll}><table className={styles.list}>
                <thead>
                    <tr>
                        <th>{translate("reports.date")}</th>
                        <th>{translate("transactions.time")}</th>
                        <th>{translate("reports.type")}</th>
                        {/* <th>{translate("reports.category")}</th> */}
                        <th>{translate("reports.description")}</th>
                        <th>{translate("dashboard.amount")}</th><th colSpan={2}>{translate("products.actions")}</th>
                    </tr>
                </thead>
                <tbody>
                    {transactions?.slice().sort((a: Transaction, b: Transaction) => new Date(b.time).valueOf() - new Date(a.time).valueOf()).map((t: Transaction) => <Fragment key={t.id}>
                        <tr>
                            <td>{new Date(t.time).toLocaleDateString(locale)}</td>
                            <td>{new Date(t.time).toLocaleTimeString(locale)}</td>
                            <td>{t.type === "Income" ? translate("common.income") : t.type === "Expense" ? translate("common.expenses") : t.type}</td>
                            {/* <td>{findCategoryById(t.categoryId)}</td> */}
                            <td>{t.description}</td>
                            <td>{formatMoney(t.amount ?? 0, "USD", locale)}</td>
                            <td><button className={styles.editButton} onClick={(e) => toggleEditForm(e, `${t.id}-form`)}>{translate("products.edit")}</button></td>
                            <td><button className={styles.deleteButton} disabled={deletingId !== null} onClick={(e) => deleteTransaction(e, t.id)}>{translate("products.delete")}</button></td>
                        </tr>
                        <tr id={`${t.id}-form`} hidden>
                            <td colSpan={7}>
                                <TransactionForm
                                    action="PUT"
                                    actionUrl={`/transaction/${t.id}`}
                                    transaction={t}
                                    headerText={translate("transactions.edit")}
                                    buttonText={translate("common.save")}
                                />
                            </td>
                        </tr>
                    </Fragment>)}
                </tbody>
            </table></div>
        </div>
    );
}

export default TransactionList;
