import { useQuery } from "@tanstack/react-query";
import { getTransactions, TransactionResponse } from "../api/transactionApi";
import { getUserId } from "../utils/auth";
import { parseLocalDate } from "../utils/date";

export interface MonthlyData {
    month: string;
    income: number;
    expenses: number;
}

// Internal transfers between a user's own accounts are tagged with this
// category (see backend TransferBetweenAccounts). They move money but are
// neither income nor expense, so they must not inflate monthly totals.
const TRANSFER_CATEGORY = "Transfer";

interface MonthlyBucket extends MonthlyData {
    sortKey: string;
}

export const groupByMonth = (transactions: TransactionResponse[]): MonthlyData[] => {
    const map = new Map<string, MonthlyBucket>();

    transactions
        .filter((t) => t.category !== TRANSFER_CATEGORY)
        .forEach((t) => {
            const date = parseLocalDate(t.paymentDate);
            const sortKey = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, "0")}`;
            const monthLabel = date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
            const existing = map.get(sortKey) || { month: monthLabel, income: 0, expenses: 0, sortKey };

            if (t.type === "CREDIT") {
                existing.income += t.amount || 0;
            } else {
                existing.expenses += t.amount || 0;
            }

            map.set(sortKey, existing);
        });

    return Array.from(map.values())
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
        .map(({ month, income, expenses }) => ({ month, income, expenses }));
};

export const useMonthlyData = () => {
    const query = useQuery({
        queryKey: ["transactions", getUserId()],
        queryFn: ({ signal }) => getTransactions(getUserId(), signal),
    });

    const monthlyData = query.data ? groupByMonth(query.data) : [];

    return {
        monthlyData,
        transactions: query.data || [],
        loading: query.isLoading,
        error: query.isError ? "Failed to load monthly data." : null,
    };
};
