import { describe, it, expect } from "vitest";
import { groupByMonth } from "./useMonthlyData";
import { TransactionResponse } from "../api/transactionApi";

const tx = (overrides: Partial<TransactionResponse>): TransactionResponse => ({
    id: overrides.id ?? Math.random().toString(),
    name: "Transaction",
    description: "",
    amount: 0,
    paymentDate: "2025-01-01",
    type: "DEBIT",
    category: "Food",
    ...overrides,
});

describe("groupByMonth", () => {
    it("excludes internal transfers from income and expenses", () => {
        const transactions: TransactionResponse[] = [
            tx({ paymentDate: "2025-01-10", type: "DEBIT", category: "Food", amount: 50 }),
            tx({ paymentDate: "2025-01-12", type: "DEBIT", category: "Transfer", amount: 1000 }),
            tx({ paymentDate: "2025-01-12", type: "CREDIT", category: "Transfer", amount: 1000 }),
        ];

        const result = groupByMonth(transactions);

        expect(result).toHaveLength(1);
        expect(result[0].expenses).toBe(50);
        expect(result[0].income).toBe(0);
    });

    it("orders months chronologically across year boundaries", () => {
        const transactions: TransactionResponse[] = [
            tx({ paymentDate: "2026-01-05", type: "CREDIT", amount: 10 }),
            tx({ paymentDate: "2025-12-05", type: "CREDIT", amount: 20 }),
            tx({ paymentDate: "2025-06-05", type: "CREDIT", amount: 30 }),
        ];

        const result = groupByMonth(transactions);

        expect(result.map((m) => m.income)).toEqual([30, 20, 10]);
    });
});
