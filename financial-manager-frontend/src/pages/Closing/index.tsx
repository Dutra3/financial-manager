import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { archiveMonth, getArchivedClosings, reopenMonth, ArchivedClosing } from "../../api/dashboardApi";
import { getErrorMessage } from "../../utils/errors";
import { FiArchive, FiFolder } from "react-icons/fi";
import { Header } from "../../components/Header";
import { SideBar } from "../../components/SideBar";
import { getMonthlyClosing, MonthlyClosing } from "../../api/dashboardApi";
import { useQuery } from "@tanstack/react-query";
import { Box, Typography, Paper, CircularProgress, IconButton, LinearProgress, Chip, Button } from "@mui/material";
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
    const queryClient = useQueryClient();
    const userId = getUserId();
    const [cursor, setCursor] = useState({ month: today.getMonth() + 1, year: today.getFullYear() });
    const [viewingArchive, setViewingArchive] = useState<ArchivedClosing | null>(null);
    const [actionError, setActionError] = useState("");

    const { data, isLoading, error } = useQuery<MonthlyClosing>({
        queryKey: ["monthlyClosing", userId, cursor.month, cursor.year],
        queryFn: () => getMonthlyClosing(userId, cursor.month, cursor.year),
        retry: false,
        enabled: !viewingArchive,
    });

    const { data: archived = [] } = useQuery<ArchivedClosing[]>({
        queryKey: ["archivedClosings", userId],
        queryFn: () => getArchivedClosings(userId),
    });

    const refreshArchives = () => queryClient.invalidateQueries({ queryKey: ["archivedClosings", userId] });

    const archiveMutation = useMutation({
        mutationFn: () => archiveMonth(userId, cursor.month, cursor.year),
        onSuccess: (closing) => { setActionError(""); refreshArchives(); setViewingArchive(closing); },
        onError: (err: any) => setActionError(getErrorMessage(err, "Failed to close the month")),
    });

    const reopenMutation = useMutation({
        mutationFn: (m: { month: number; year: number }) => reopenMonth(userId, m.month, m.year),
        onSuccess: (_, m) => {
            setActionError("");
            refreshArchives();
            if (viewingArchive && viewingArchive.month === m.month && viewingArchive.year === m.year) setViewingArchive(null);
        },
        onError: (err: any) => setActionError(getErrorMessage(err, "Failed to reopen the month")),
    });

    const shift = (delta: number) => {
        const d = new Date(cursor.year, cursor.month - 1 + delta, 1);
        setCursor({ month: d.getMonth() + 1, year: d.getFullYear() });
    };

    const label = new Date(cursor.year, cursor.month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
    const isCurrentMonth = cursor.month === today.getMonth() + 1 && cursor.year === today.getFullYear();
    const viewedIsArchived = archived.some((a) => a.month === cursor.month && a.year === cursor.year);
    const displayed: MonthlyClosing | undefined = viewingArchive ? viewingArchive.summary : data;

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
                            {!viewingArchive && !viewedIsArchived && (
                                <Button size="small" variant="contained" startIcon={<FiArchive />} onClick={() => archiveMutation.mutate()} disabled={archiveMutation.isPending}>
                                    {archiveMutation.isPending ? "Closing..." : "Close month"}
                                </Button>
                            )}
                            {(viewingArchive || viewedIsArchived) && (
                                <Button size="small" variant="outlined" onClick={() => reopenMutation.mutate({ month: cursor.month, year: cursor.year })} disabled={reopenMutation.isPending}
                                    sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                                    Reopen month
                                </Button>
                            )}
                        </div>
                    }
                />

                {viewingArchive && (
                    <Paper sx={{ padding: 2, mb: 2, backgroundColor: "var(--primary-color)", display: "flex", alignItems: "center", gap: 1, flexWrap: "wrap" }}>
                        <FiFolder />
                        <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                            Viewing the archived closing of {label} (closed {new Date(viewingArchive.closedAt).toLocaleDateString("pt-BR")}). Transactions in this month can no longer be edited.
                        </Typography>
                        <Button size="small" variant="outlined" onClick={() => setViewingArchive(null)} sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>Back to live</Button>
                    </Paper>
                )}
                {actionError && <Typography color="error" sx={{ mb: 1 }}>{actionError}</Typography>}
                {viewedIsArchived && !viewingArchive && (
                    <Paper sx={{ padding: 2, mb: 2, backgroundColor: "var(--primary-color)" }}>
                        <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                            This month is closed. Transactions can no longer be edited until it is reopened.
                        </Typography>
                    </Paper>
                )}
                {isLoading && !viewingArchive ? (
                    <Box sx={{ display: "flex", justifyContent: "center", padding: 4 }}>
                        <CircularProgress />
                    </Box>
                ) : error || !displayed ? (
                    <Typography color="error">Failed to load monthly closing.</Typography>
                ) : displayed.transactionCount === 0 ? (
                    <Paper sx={{ padding: 4, textAlign: "center", backgroundColor: "var(--primary-color)" }}>
                        <Typography sx={{ color: "var(--text-color)" }}>No transactions in this month.</Typography>
                    </Paper>
                ) : (
                    <>
                        <div className="closing-kpis">
                            <Kpi label="Income" value={formatCurrency(displayed.income)} delta={formatDelta(displayed.income, displayed.previousIncome)} color="#4caf50" />
                            <Kpi label="Expenses" value={formatCurrency(displayed.expenses)} delta={formatDelta(displayed.expenses, displayed.previousExpenses)} color="#f44336" />
                            <Kpi label="Net result" value={formatCurrency(displayed.net)} color={displayed.net >= 0 ? "#4caf50" : "#f44336"} />
                            <Kpi label="Savings rate" value={`${displayed.savingsRate.toFixed(1)}%`} delta={`${displayed.transactionCount} transactions`} />
                        </div>

                        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "2fr 1fr" }, gap: 2 }}>
                            <Paper sx={{ padding: 3, backgroundColor: "var(--primary-color)" }}>
                                <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 2 }}>Top expenses</Typography>
                                {displayed.topExpenses.length === 0 ? (
                                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7 }}>No expenses this month.</Typography>
                                ) : (
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
                                        {displayed.topExpenses.map((c) => (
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
                                {displayed.budgetsOk + displayed.budgetsWarning + displayed.budgetsExceeded === 0 ? (
                                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7 }}>No budgets set for this month.</Typography>
                                ) : (
                                    <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                                        <Chip label={`${displayed.budgetsOk} within limit`} color="success" variant="outlined" />
                                        <Chip label={`${displayed.budgetsWarning} approaching limit`} color="warning" variant="outlined" />
                                        <Chip label={`${displayed.budgetsExceeded} exceeded`} color="error" variant="outlined" />
                                    </Box>
                                )}
                            </Paper>
                        </Box>
                    </>
                )}

                {archived.length > 0 && (
                    <Paper sx={{ padding: 3, mt: 2, backgroundColor: "var(--primary-color)" }}>
                        <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 2 }}>Closed months</Typography>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                            {archived.map((a) => (
                                <Box key={a.id} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1, flexWrap: "wrap" }}>
                                    <Typography sx={{ color: "var(--text-color)", fontSize: "0.9rem" }}>
                                        {new Date(a.year, a.month - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                                        {" · "}net {formatCurrency(a.summary.net)} · closed {new Date(a.closedAt).toLocaleDateString("pt-BR")}
                                    </Typography>
                                    <Box sx={{ display: "flex", gap: 1 }}>
                                        <Button size="small" variant="outlined" onClick={() => {
                                            setCursor({ month: a.month, year: a.year });
                                            setViewingArchive(a);
                                        }} sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>View</Button>
                                        <Button size="small" variant="outlined" color="warning" onClick={() => reopenMutation.mutate({ month: a.month, year: a.year })}>Reopen</Button>
                                    </Box>
                                </Box>
                            ))}
                        </Box>
                    </Paper>
                )}
            </div>
        </main>
    );
};

export { Closing };
