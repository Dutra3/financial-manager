import { AssetType } from "../../api/assetApi";

export const TABS: { value: AssetType; label: string }[] = [
    { value: "STOCK", label: "Stocks" },
    { value: "REIT", label: "REITs" },
    { value: "ETF", label: "ETFs" },
    { value: "BOND", label: "Bonds" },
];

export const ALLOCATION_COLORS = ["#1976d2", "#4caf50", "#ff9800", "#9c27b0", "#00bcd4"];

export const formatPrice = (price: number) =>
    `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;

export const formatMetric = (value: number | null | undefined) =>
    value != null ? value.toFixed(2) : "—";
