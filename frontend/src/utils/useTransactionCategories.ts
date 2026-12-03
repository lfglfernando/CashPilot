import useSWR from "swr";
import API_BASE_URL from "../services/api";

const fetcher = (url: string) => fetch(url).then((res: Response) => res.json());

function useTransactionCategories() {
    const { data, error, isLoading } = useSWR(`${API_BASE_URL}/transcat/all`, fetcher);

    return {
        categories: data,
        isLoading,
        isError: error
    }
}

export default useTransactionCategories;
