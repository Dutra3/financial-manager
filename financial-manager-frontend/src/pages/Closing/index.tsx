import { useState } from "react";
import { Header } from "../../components/Header";
import { SideBar } from "../../components/SideBar";
import { getMonthlyClosing, MonthlyClosing } from "../../api/dashboardApi";
import { useQuery } from "@tanstack/react-query";
import { Box, Typography, Paper, CircularProgress, IconButton, LinearProgress, Chip } from "@mui/material";
import { FiChevronLeft, FiChevronRight } from "react-icons/fi";
import "./Closing.css";
import { getUserId } from "../../utils/auth";

const formatCurrency = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const formatDelta = (current: number, previous: number) => {
    if (previous === 0) return current === 0 ? "Same as last month" : "No data last month";
    const pct = ((current - previous) / previous) * 100;
    return `${pct >= 0 ? "+" : ""}${pct.toFixed(1)}% vs last month`;
};

const Kpi = ({ label, value, delta, color }: { label: string; value: string; delta?: string; color?: string }) => (
    <div className="closing-kpi">
        <span className="closing-kpi-label">{label}</span>
        <span className="closing-kpi-value" style={color ? { color } : undefined}>{value}</span>
        {delta && <span className="closing-kpi-delta">{delta}</span>}
    </div>
);

const Closing = () => {
    const today = new Date();
    const [cursor, setCursor] = useState({ month: today.getMonth() + 1, year: today.getFullYear() });

    const { data, isLoading, error } = useQuery<MonthlyClosing>({
        queryKey: ["monthlyClosing", getUserId(), cursor.month, cursor.year],
        queryFn: () => getMonthlyClosing(getUserId(), cursor.month, cursor.year),
        retry: false,
    });

    const shift = (delta: number) => {
        const d = new Date(cursor.year, cursor.month - 1 + delta, 1);
        setCursor({ month: d.getMonth() + 1, year: d.getFullYear() });
    };

    const label = new Date(cursor.year, cursor.month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const isCurrentMonth = cursor.month === today.getMonth() + 1 && cursor.year === today.getFullYear();

    return (
        <main className="closing-container">
            <SideBar page="closing"/>
            <div className="closing-content">
                <Header
                    kicker="FECHAMENTO"
                    title="Fechamento mensal"
                    subtitle="Revise receitas, despesas, principais categorias e orçamentos do mês."
                    actions={
                        <div className="closing-month-nav">
                            <IconButton onClick={() => shift(-1)} aria-label="Previous month" sx={{ color: "var(--text-color)" }}><FiChevronLeft /></IconButton>
                            <span className="closing-month-label">{label}</span>
                            <IconButton onClick={() => shift(1)} disabled={isCurrentMonth} aria-label="Next month" sx={{ color: "var(--text-color)" }}><FiChevronRight /></IconButton>
                        </div>
                    }
                />

                {isLoading ? (
                    <Box sx={{ display: "flex", justifyContent: "center", padding: 4 }}>
                        <CircularProgress />
                    </Box>
                ) : error || !data ? (
                    <Typography color="error">Failed to load monthly closing.</Typography>
                ) : data.transactionCount === 0 ? (
                    <Paper sx={{ padding: 4, textAlign: "center", backgroundColor: "var(--primary-color)" }}>
                        <Typography sx={{ color: "var(--text-color)" }}>No transactions in this month.</Typography>
                    </Paper>
                ) : (
                    <>
                        <div className="closing-kpis">
                            <Kpi label="Income" value={formatCurrency(data.income)} delta={formatDelta(data.income, data.previousIncome)} color="#4caf50" />
                            <Kpi label="Expenses" value={formatCurrency(data.expenses)} delta={formatDelta(data.expenses, data.previousExpenses)} color="#f44336" />
                            <Kpi label="Net result" value={formatCurrency(data.net)} color={data.net >= 0 ? "#4caf50" : "#f44336"} />
                            <Kpi label="Savings rate" value={`${data.savingsRate.toFixed(1)}%`} delta={`${data.transactionCount} transactions`} />
                        </div>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" }, gap: 2 }}>
                            <Paper sx={{ padding: 3, backgroundColor: "var(--primary-color)" }}>
                                <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 2 }}>Top expenses</Typography>
                                {data.topExpenses.length === 0 ? (
                                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7 }}>No expenses this month.</Typography>
                                ) : (
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                        {data.topExpenses.map((c) => (
                                            <Box key={c.categoryName}>
                                                <Box sx={{ display: "flex", justifyContent: "space-between", marginBottom: 0.5 }}>
                                                    <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>{c.categoryName}</Typography>
                                                    <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem", fontWeight: "bold" }}>
                                                        {formatCurrency(c.amount)} · {c.share.toFixed(1)}%
                                                    </Typography>
                                                </Box>
                                                <LinearProgress
                                                    variant="determinate"
                                                    value={Math.min(c.share, 100)}
                                                    sx={{ height: 8, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.1)" }}
                                                />
                                            </Box>
                                        ))}
                                    </Box>
                                )}
                            </Paper>

                            <Paper sx={{ padding: 3, backgroundColor: "var(--primary-color)" }}>
                                <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 2 }}>Budgets</Typography>
                                {data.budgetsOk + data.budgetsWarning + data.budgetsExceeded === 0 ? (
                                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7 }}>No budgets set for this month.</Typography>
                                ) : (
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                        <Chip label={`${data.budgetsOk} within limit`} color="success" variant="outlined" />
                                        <Chip label={`${data.budgetsWarning} approaching limit`} color="warning" variant="outlined" />
                                        <Chip label={`${data.budgetsExceeded} exceeded`} color="error" variant="outlined" />
                                    </Box>
                                )}
                            </Paper>
                        </Box>
                    </>
                )}
            </div>
        </main>
    );
};

export { Closing };
