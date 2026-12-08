import { Fragment, type MouseEvent } from "react";
import API_BASE_URL from "../../services/api";
import { useTransactionCategories, type TransactionCategory } from "../../utils/useTransactionCategories";
import styles from "./TransCatList.module.scss";
import TransCatForm from "./TransCatForm";

interface TransCatListProps { }

function TransCatList({ }: TransCatListProps) {
    const { categories } = useTransactionCategories();
    const token =
        localStorage.getItem("cashPilotToken") ||
        sessionStorage.getItem("cashPilotToken");

    function toggleEditForm(e: MouseEvent, id: string) {
        e.preventDefault();

        const row = document.getElementById(id);
        row?.toggleAttribute("hidden");
    }

    function deleteTransCat(e: MouseEvent, id: number | null) {
        e.preventDefault();
        if (!id) {
            console.log("Error! This transaction category has no id!");
            return;
        }

        const url = `${API_BASE_URL}/transcat/${id}`;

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
            <h2>Transaction Categories</h2>
            <table className={styles.list}>
                <thead>
                    <tr>
                        <th>Category</th>
                    </tr>
                </thead>
                <tbody>
                    {categories?.map((c: TransactionCategory) => <Fragment key={c.id}>
                        <tr>
                            <td>{c.category}</td>
                            <td><button className={styles.editButton} onClick={(e) => toggleEditForm(e, `${c.id}-catform`)}>Edit</button></td>
                            <td><button className={styles.deleteButton} onClick={(e) => deleteTransCat(e, c.id)}>Delete</button></td>
                        </tr>
                        <tr id={`${c.id}-catform`} hidden>
                            <td colSpan={3}>
                                <TransCatForm
                                    action="PUT"
                                    actionUrl={`/transcat/${c.id}`}
                                    category={c}
                                    headerText="Edit Category"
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

export default TransCatList;
