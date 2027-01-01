import { TransactionResponse } from "../api/transactionApi";

const TRANSFER_CATEGORY = "Transfer";

export interface CalendarDay {
    iso: string;
    day: number;
    inMonth: boolean;
    income: number;
    expenses: number;
    items: TransactionResponse[];
}

const toIso = (y: number, m: number, d: number) => {
    const date = new Date(y, m, d);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

export const toIsoDate = (date: Date) => toIso(date.getFullYear(), date.getMonth(), date.getDate());

// Weeks start on Sunday. `month` is 1-12. Internal transfers are left out because they
// move money between the user's own accounts and are neither income nor expense.
export const buildMonthGrid = (year: number, month: number, transactions: TransactionResponse[]): CalendarDay[] => {
    const byDay = new Map<string, TransactionResponse[]>();
    transactions
        .filter((t) => t.category !== TRANSFER_CATEGORY)
        .forEach((t) => {
            const key = t.paymentDate.slice(0, 10);
            byDay.set(key, [...(byDay.get(key) ?? []), t]);
        });

    const leading = new Date(year, month - 1, 1).getDay();
    const daysInMonth = new Date(year, month, 0).getDate();
    const total = Math.ceil((leading + daysInMonth) / 7) * 7;

    return Array.from({ length: total }, (_, i) => {
        const date = new Date(year, month - 1, 1 - leading + i);
        const iso = toIsoDate(date);
        const items = byDay.get(iso) ?? [];
        return {
            iso,
            day: date.getDate(),
            inMonth: date.getMonth() === month - 1,
            income: items.filter((t) => t.type === "CREDIT").reduce((sum, t) => sum + t.amount, 0),
            expenses: items.filter((t) => t.type !== "CREDIT").reduce((sum, t) => sum + t.amount, 0),
            items,
        };
    });
};

export interface MonthSummary {
    income: number;
    expenses: number;
    scheduledIncome: number;
    scheduledExpenses: number;
}

// Realized = dated today or earlier; scheduled = dated after today. As days pass, each
// item moves from scheduled into income/expenses. Past months are fully realized and
// future months fully scheduled.
export const summarizeMonth = (grid: CalendarDay[], todayIso: string): MonthSummary => {
    const days = grid.filter((d) => d.inMonth);
    const sum = (list: CalendarDay[], field: "income" | "expenses") => list.reduce((total, d) => total + d[field], 0);
    const realized = days.filter((d) => d.iso <= todayIso);
    const scheduled = days.filter((d) => d.iso > todayIso);
    return {
        income: sum(realized, "income"),
        expenses: sum(realized, "expenses"),
        scheduledIncome: sum(scheduled, "income"),
        scheduledExpenses: sum(scheduled, "expenses"),
    };
};

// A payday beyond the month's length (e.g. 31 in February) falls on the last day.
export const paydayIso = (year: number, month: number, payDay: number) => {
    const daysInMonth = new Date(year, month, 0).getDate();
    return toIso(year, month - 1, Math.min(payDay, daysInMonth));
};
