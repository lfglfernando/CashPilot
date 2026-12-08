import useSWR from "swr";
import API_BASE_URL from "../services/api";

export interface TransactionCategory {
    id: number | null;
    category: string;
}

const fetcher = (url: string) => fetch(url).then((res: Response) => {
    if (!res.ok) throw new Error("Unable to load categories.");
    return res.json();
});

export function useTransactionCategories() {
    const { data, error, isLoading } = useSWR(`${API_BASE_URL}/transcat/all`, fetcher);

    return {
        categories: data,
        isLoading,
        isError: error
    }
}
