import { useTranslation } from "react-i18next";
import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import TransactionList from "../components/transactions/TransactionList";
import TransactionForm from "../components/transactions/TransactionForm";
import TransCatList from "../components/transactions/TransCatList";
import TransCatForm from "../components/transactions/TransCatForm";
import styles from "./Transactions.module.scss";

function Transactions() {
    const { t } = useTranslation();
    return (
        <div className={styles.layout}>
            <DashboardSidebar />

            <main className={styles.transactions}>
                <h1>{t("navigation.transactions")}</h1>
                <TransactionList />
                <TransactionForm
                    action="POST"
                    actionUrl="/transaction/new"
                    headerText={t("transactions.new")}
                    buttonText={t("transactions.add")}
                />
                <TransCatList />
                <TransCatForm
                    action="POST"
                    actionUrl="/transcat/new"
                    headerText={t("categories.new")}
                    buttonText={t("categories.add")}
                />
            </main>
        </div>
    );
}

export default Transactions;
