import DashboardSidebar from "../components/dashboard/DashboardSidebar";
import TransactionList from "../components/transactions/TransactionList";
import TransactionForm from "../components/transactions/TransactionForm";
import TransCatList from "../components/transactions/TransCatList";
import TransCatForm from "../components/transactions/TransCatForm";
import styles from "./Transactions.module.scss";

function Transactions() {
    return (
        <div className={styles.layout}>
            <DashboardSidebar />

            <main className={styles.transactions}>
                <TransactionList />
                <TransactionForm
                    action="POST"
                    actionUrl="/transaction/new"
                    headerText="Record a New Transaction"
                    buttonText="Add Transaction"
                />
                <TransCatList />
                <TransCatForm
                    action="POST"
                    actionUrl="/transcat/new"
                    headerText="Create a New Category"
                    buttonText="Add Category"
                />
            </main>
        </div>
    );
}

export default Transactions;
