import { describe, it, expect } from "vitest";
import { buildMonthGrid, paydayIso } from "./calendar";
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
