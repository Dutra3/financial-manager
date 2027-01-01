import { ImportRule } from "../api/importRuleApi";
import { OfxTransaction } from "./ofx";

export interface RuleTarget {
    name: string;
    description: string;
    trnType: string;
    amount: number; // signed, as in the OFX file
}

const directionOf = (amount: number): "DEBIT" | "CREDIT" => (amount < 0 ? "DEBIT" : "CREDIT");

const matches = (rule: ImportRule, tx: RuleTarget) => {
    if (rule.direction !== "ANY" && rule.direction !== directionOf(tx.amount)) return false;
    if (rule.matchType === "TRNTYPE") {
        return tx.trnType.toUpperCase() === rule.pattern.toUpperCase();
    }
    const haystack = `${tx.name} ${tx.description}`.toUpperCase();
    return haystack.includes(rule.pattern.toUpperCase());
};

// First matching rule wins; rules are returned by the API ordered by creation,
// so earlier (more general) rules take precedence over later ones only if listed first.
export const categoryIdFor = (tx: RuleTarget, rules: ImportRule[]): string | null => {
    const rule = rules.find((r) => matches(r, tx));
    return rule ? rule.categoryId : null;
};

export const countRuleMatches = (rows: OfxTransaction[], rules: ImportRule[]) =>
    rows.filter((r) => categoryIdFor(r, rules) !== null).length;
