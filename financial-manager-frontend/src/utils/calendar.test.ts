import { describe, it, expect } from "vitest";
import { buildMonthGrid, paydayIso, summarizeMonth } from "./calendar";
import { TransactionResponse } from "../api/transactionApi";

const tx = (over: Partial<TransactionResponse>): TransactionResponse => ({
    id: "1", name: "x", description: "", amount: 10, paymentDate: "2026-11-10", type: "DEBIT", category: "Food", ...over,
});

describe("buildMonthGrid", () => {
    it("pads to whole Sunday-first weeks around the month", () => {
        const grid = buildMonthGrid(2026, 11, []); // Nov 1 2026 is a Sunday, 30 days
        expect(grid).toHaveLength(35);
        expect(grid[0]).toMatchObject({ iso: "2026-11-01", inMonth: true });
        expect(grid[34]).toMatchObject({ iso: "2026-12-05", inMonth: false });
    });

    it("includes leading days from the previous month", () => {
        const grid = buildMonthGrid(2026, 12, []); // Dec 1 2026 is a Tuesday
        expect(grid[0]).toMatchObject({ iso: "2026-11-29", inMonth: false });
        expect(grid[2]).toMatchObject({ iso: "2026-12-01", inMonth: true });
    });

    it("totals income and expenses per day and ignores transfers", () => {
        const grid = buildMonthGrid(2026, 11, [
            tx({ id: "a", amount: 30 }),
            tx({ id: "b", amount: 20 }),
            tx({ id: "c", amount: 500, type: "CREDIT", category: "Salary" }),
            tx({ id: "d", amount: 999, category: "Transfer" }),
        ]);
        const day = grid.find((d) => d.iso === "2026-11-10")!;
        expect(day.expenses).toBe(50);
        expect(day.income).toBe(500);
        expect(day.items).toHaveLength(3);
    });
});

describe("paydayIso", () => {
    it("clamps the payday to the last day of short months", () => {
        expect(paydayIso(2026, 2, 31)).toBe("2026-02-28");
        expect(paydayIso(2026, 11, 5)).toBe("2026-11-05");
    });
});

describe("summarizeMonth", () => {
    const items = [
        tx({ id: "a", amount: 230, paymentDate: "2027-01-01" }),
        tx({ id: "b", amount: 5000, type: "CREDIT", category: "Salary", paymentDate: "2027-01-05" }),
        tx({ id: "c", amount: 120, paymentDate: "2027-01-10" }),
    ];

    it("counts only what already happened as income/expenses, including today", () => {
        const s = summarizeMonth(buildMonthGrid(2027, 1, items), "2027-01-01");
        expect(s).toEqual({ income: 0, expenses: 230, scheduledIncome: 5000, scheduledExpenses: 120 });
    });

    it("moves scheduled items into realized as days pass", () => {
        const s = summarizeMonth(buildMonthGrid(2027, 1, items), "2027-01-05");
        expect(s).toEqual({ income: 5000, expenses: 230, scheduledIncome: 0, scheduledExpenses: 120 });
    });

    it("treats past months as fully realized and future months as fully scheduled", () => {
        expect(summarizeMonth(buildMonthGrid(2027, 1, items), "2027-03-01")).toMatchObject({ income: 5000, scheduledIncome: 0, scheduledExpenses: 0 });
        expect(summarizeMonth(buildMonthGrid(2027, 1, items), "2026-12-15")).toMatchObject({ income: 0, expenses: 0, scheduledIncome: 5000 });
    });
});
