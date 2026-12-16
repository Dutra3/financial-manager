import { describe, it, expect } from "vitest";
import { computeKpis } from "./useDashboardKpis";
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

describe("computeKpis", () => {
    it("excludes internal transfers from savings rate and top category", () => {
        const transactions: TransactionResponse[] = [
            tx({ paymentDate: "2025-01-05", type: "CREDIT", category: "Salary", amount: 1000 }),
            tx({ paymentDate: "2025-01-10", type: "DEBIT", category: "Food", amount: 100 }),
            tx({ paymentDate: "2025-01-12", type: "DEBIT", category: "Transfer", amount: 5000 }),
            tx({ paymentDate: "2025-01-12", type: "CREDIT", category: "Transfer", amount: 5000 }),
        ];

        const kpis = computeKpis(transactions);

        expect(kpis.savingsRate).toBeCloseTo(90);
        expect(kpis.avgMonthlyExpense).toBe(100);
        expect(kpis.topCategory).toEqual({ name: "Food", amount: 100 });
    });

    it("returns zeroed kpis when only transfers exist", () => {
        const transactions: TransactionResponse[] = [
            tx({ paymentDate: "2025-01-12", type: "DEBIT", category: "Transfer", amount: 500 }),
            tx({ paymentDate: "2025-01-12", type: "CREDIT", category: "Transfer", amount: 500 }),
        ];

        const kpis = computeKpis(transactions);

        expect(kpis).toEqual({ savingsRate: 0, avgMonthlyExpense: 0, topCategory: null, monthComparison: null });
    });
});
