import { describe, it, expect } from "vitest";
import { categoryIdFor, countRuleMatches } from "./importRules";
import { ImportRule } from "../api/importRuleApi";
import { OfxTransaction } from "./ofx";

const rule = (over: Partial<ImportRule>): ImportRule => ({
    id: "r1", accountId: null, matchType: "MEMO", pattern: "UBER", direction: "ANY", categoryId: "cat-uber", ...over,
});

const tx = (over: Partial<OfxTransaction>): OfxTransaction => ({
    fitId: "f1", name: "UBER *TRIP", trnType: "DEBIT", description: "", amount: -25.5, date: "2026-11-10", ...over,
});

describe("categoryIdFor", () => {
    it("matches a memo pattern case-insensitively against name and description", () => {
        expect(categoryIdFor(tx({}), [rule({})])).toBe("cat-uber");
        expect(categoryIdFor(tx({ name: "OTHER", description: "pagamento uber" }), [rule({})])).toBe("cat-uber");
        expect(categoryIdFor(tx({ name: "IFOOD" }), [rule({})])).toBeNull();
    });

    it("matches TRNTYPE exactly", () => {
        const r = rule({ matchType: "TRNTYPE", pattern: "debit" });
        expect(categoryIdFor(tx({ trnType: "DEBIT" }), [r])).toBe("cat-uber");
        expect(categoryIdFor(tx({ trnType: "CREDIT" }), [r])).toBeNull();
    });

    it("respects the direction constraint", () => {
        const expenseOnly = rule({ direction: "DEBIT" });
        expect(categoryIdFor(tx({ amount: -10 }), [expenseOnly])).toBe("cat-uber");
        expect(categoryIdFor(tx({ amount: 10 }), [expenseOnly])).toBeNull();
    });

    it("returns the first matching rule", () => {
        const rules = [rule({ categoryId: "first" }), rule({ categoryId: "second", pattern: "TRIP" })];
        expect(categoryIdFor(tx({}), rules)).toBe("first");
    });

    it("counts how many rows a rule set covers", () => {
        const rows = [tx({}), tx({ name: "SALARY", amount: 5000, trnType: "CREDIT" })];
        expect(countRuleMatches(rows, [rule({})])).toBe(1);
    });
});
