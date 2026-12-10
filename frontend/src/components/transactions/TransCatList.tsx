import { getAccessToken } from "../../services/authStorage";
import { useTranslation } from "react-i18next";
import { Fragment, useState, type MouseEvent } from "react";
import API_BASE_URL from "../../services/api";
import { useTransactionCategories, type TransactionCategory } from "../../utils/useTransactionCategories";
import styles from "./TransCatList.module.scss";
import TransCatForm from "./TransCatForm";

interface TransCatListProps { }

function TransCatList({ }: TransCatListProps) {
    const { t } = useTranslation();
    const { categories, isLoading, isError } = useTransactionCategories();
    const token = getAccessToken();
    const [error, setError] = useState("");
    const [deletingId, setDeletingId] = useState<number | null>(null);

    function toggleEditForm(e: MouseEvent, id: string) {
        e.preventDefault();

        const row = document.getElementById(id);
        row?.toggleAttribute("hidden");
    }

    async function deleteTransCat(e: MouseEvent, id: number | null) {
        e.preventDefault();
        if (!id) {
            console.log("Error! This transaction category has no id!");
            return;
        }

        const url = `${API_BASE_URL}/transcat/${id}`;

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

            if (!response.ok) throw new Error("errors.categoryDelete");
            window.location.reload();
        } catch { setError("errors.categoryDelete"); }
        finally { setDeletingId(null); }
    }

    return (
        <div className={styles.card}>
            <h2>{t("categories.title")}</h2>
            {isLoading && <p role="status">{t("common.loading")}</p>}
            {(error || isError) && <p role="alert">{t(error || "errors.categoriesLoad")}</p>}
            <div className={styles.tableScroll}><table className={styles.list}>
                <thead>
                    <tr>
                        <th>{t("reports.category")}</th><th colSpan={2}>{t("products.actions")}</th>
                    </tr>
                </thead>
                <tbody>
                    {categories?.map((c: TransactionCategory) => <Fragment key={c.id}>
                        <tr>
                            <td>{c.category}</td>
                            <td><button className={styles.editButton} onClick={(e) => toggleEditForm(e, `${c.id}-catform`)}>{t("products.edit")}</button></td>
                            <td><button className={styles.deleteButton} disabled={deletingId !== null} onClick={(e) => deleteTransCat(e, c.id)}>{t("products.delete")}</button></td>
                        </tr>
                        <tr id={`${c.id}-catform`} hidden>
                            <td colSpan={3}>
                                <TransCatForm
                                    action="PUT"
                                    actionUrl={`/transcat/${c.id}`}
                                    category={c}
                                    headerText={t("categories.edit")}
                                    buttonText={t("common.save")}
                                />
                            </td>
                        </tr>
                    </Fragment>)}
                </tbody>
            </table></div>
        </div>
    );
}

export default TransCatList;
