import { getAccessToken } from "../services/authStorage";
import useSWR from "swr";
import API_BASE_URL from "../services/api";

export interface Transaction {
    id: number | null;
    time: string;
    type: string;
    categoryId: number;
    category?: string | null;
    description: string;
    amount: number;
}

export function useTransaction(id: number | null = null) {
    const token = getAccessToken();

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
        useSWR(token ? [`${API_BASE_URL}/transaction/${id}`, token] : null, ([url]) => fetcher(url)) :
        useSWR(token ? [`${API_BASE_URL}/transaction/all`, token] : null, ([url]) => fetcher(url));

    return {
        transactions: data,
        isError: error,
        isLoading
    }
}
