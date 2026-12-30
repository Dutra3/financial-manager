import { AssetType } from "../../api/assetApi";

export const TABS: { value: AssetType; label: string }[] = [
    { value: "STOCK", label: "Stocks" },
    { value: "REIT", label: "REITs" },
    { value: "ETF", label: "ETFs" },
    { value: "BOND", label: "Bonds" },
];

export const ALLOCATION_COLORS = ["#1976d2", "#4caf50", "#ff9800", "#9c27b0", "#00bcd4"];

// Catalog assets are B3 tickers priced in BRL by brapi; labeling them with a
// bare "$" read as USD and made every value look wrong by nearly 5x.
export const formatPrice = (price: number) =>
    `R$${price.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export const formatMetric = (value: number | null | undefined) =>
    value != null ? value.toFixed(2) : "—";

export const formatQuoteAge = (timestamps: (string | null | undefined)[]): string | null => {
    const parsed = timestamps
        .filter((t): t is string => !!t)
        .map((t) => new Date(t).getTime())
        .filter((t) => !Number.isNaN(t));
    if (parsed.length === 0) return null;
    return new Date(Math.max(...parsed)).toISOString();
};
