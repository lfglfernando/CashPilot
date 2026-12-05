import useSWR from "swr";
import API_BASE_URL from "../services/api";

export interface Transaction {
    id: number | null;
    time: string;
    type: string;
    categoryId: number;
    description: string;
    amount: number;
}

export function useTransaction(id: number | null = null) {
    const token =
        localStorage.getItem("cashPilotToken") ||
        sessionStorage.getItem("cashPilotToken");

    const fetcher = async (url: string) => fetch(url, {
        method: "GET",
        headers: {
            Authorization: `Bearer ${token}`
        }
    }).then((res: Response) => {
        if (!res.ok) throw new Error("Unable to load transactions.");
        return res.json();
    });

    const { data, error, isLoading } = id ?
        useSWR(`${API_BASE_URL}/transaction/${id}`, fetcher) :
        useSWR(`${API_BASE_URL}/transaction/all`, fetcher);

    return {
        transactions: data,
        isError: error,
        isLoading
    }
}
