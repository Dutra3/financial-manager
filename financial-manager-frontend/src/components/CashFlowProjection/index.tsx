import { useMemo } from "react";
import { Box, Typography, Paper, Alert } from "@mui/material";
import { FiTrendingUp } from "react-icons/fi";
import { TransactionResponse } from "../../api/transactionApi";
import { useExchangeRates, convertCurrency, Currency } from "../../utils/currency";

const formatCurrency = (value: number, currency: Currency, rates: any) =>
    `${currency} ${convertCurrency(value, rates, currency).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

interface CashFlowProjectionProps {
    balance: number;
    transactions: TransactionResponse[];
    currency: Currency;
}

export const monthlyNet = (transactions: TransactionResponse[]): number[] => {
    const map = new Map<string, number>();
    transactions.forEach((t) => {
        const key = `${t.paymentDate.slice(0, 7)}`;
        const delta = t.type === "CREDIT" ? (t.amount || 0) : -(t.amount || 0);
        map.set(key, (map.get(key) || 0) + delta);
    });
    return Array.from(map.values());
};

const CashFlowProjection = ({ balance, transactions, currency }: CashFlowProjectionProps) => {
    const { data: rates } = useExchangeRates("USD");

    const { avgNet, monthsWithData } = useMemo(() => {
        const nets = monthlyNet(transactions).slice(-6);
        if (nets.length === 0) return { avgNet: 0, monthsWithData: 0 };
        return { avgNet: nets.reduce((a, b) => a + b, 0) / nets.length, monthsWithData: nets.length };
    }, [transactions]);

    if (monthsWithData === 0) {
        return null;
    }

    const horizons = [3, 6, 12];
    const worstNegative = horizons.some(m => balance + avgNet * m < 0);

    return (
        <Paper sx={{ padding: 3, backgroundColor: "var(--primary-color)" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, marginBottom: 2 }}>
                <FiTrendingUp color="var(--text-color)" />
                <Typography variant="h6" sx={{ color: "var(--text-color)" }}>Cash Flow Projection</Typography>
            </Box>
            <Typography sx={{ color: "var(--text-color)", opacity: 0.7, fontSize: "0.85rem", marginBottom: 2 }}>
                Based on your average net cash flow of {formatCurrency(avgNet, currency, rates)} over the last {monthsWithData} month{monthsWithData > 1 ? "s" : ""}.
            </Typography>
            {worstNegative && (
                <Alert severity="warning" sx={{ marginBottom: 2 }} icon={false}>
                    At this pace, your balance may go negative within a year.
                </Alert>
            )}
            <Box sx={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                {horizons.map((m) => {
                    const projected = balance + avgNet * m;
                    return (
                        <Box key={m}>
                            <Typography sx={{ color: "var(--text-color)", opacity: 0.7, fontSize: "0.8rem" }}>
                                In {m} month{m > 1 ? "s" : ""}
                            </Typography>
                            <Typography sx={{
                                color: projected < 0 ? "#f44336" : "var(--text-color)",
                                fontWeight: "bold",
                                fontSize: "1.1rem",
                            }}>
                                {formatCurrency(projected, currency, rates)}
                            </Typography>
                        </Box>
                    );
                })}
            </Box>
        </Paper>
    );
};

export { CashFlowProjection };
