import { useQuery } from "@tanstack/react-query";
import { getBudgetAlerts, BudgetAlert } from "../../api/budgetApi";
import { Box, Typography, Paper, Alert } from "@mui/material";
import { FiAlertCircle, FiCheckCircle } from "react-icons/fi";
import { getUserId } from "../../utils/auth";

const formatCurrency = (value: number) => `$${value.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Renders as "Atenção agora": the one place on the dashboard that should
// surface anything that needs action today. Unlike the old version, it
// always renders so the panel has a stable spot in the layout instead of
// popping a gap in and out when there is nothing to warn about.
const DashboardBudgetAlerts = () => {
    const now = new Date();
    const currentMonth = now.getMonth() + 1;
    const currentYear = now.getFullYear();

    const { data: alerts = [], isLoading } = useQuery<BudgetAlert[]>({
        queryKey: ["budgetAlerts", getUserId(), currentMonth, currentYear],
        queryFn: () => getBudgetAlerts(getUserId(), currentMonth, currentYear),
        retry: false,
    });

    const warningAlerts = alerts.filter(a => a.status === "WARNING" || a.status === "EXCEEDED");

    return (
        <Paper sx={{ padding: 3, backgroundColor: "var(--primary-color)", height: "100%", boxSizing: "border-box" }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1, marginBottom: 2 }}>
                {warningAlerts.length > 0 ? <FiAlertCircle color="#ff9800" /> : <FiCheckCircle color="#4caf50" />}
                <Typography variant="h6" sx={{ color: "var(--text-color)" }}>Atenção agora</Typography>
            </Box>

            {isLoading ? null : warningAlerts.length === 0 ? (
                <Alert severity="success" icon={false}>
                    Nenhum orçamento em alerta este mês. Tudo sob controle.
                </Alert>
            ) : (
                <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
                    {warningAlerts.map((alert) => (
                        <Alert
                            key={alert.categoryId}
                            severity={alert.status === "EXCEEDED" ? "error" : "warning"}
                            icon={false}
                        >
                            <strong>{alert.categoryName}</strong>: Spent {formatCurrency(alert.spentAmount)} of {formatCurrency(alert.budgetAmount)} ({alert.percentage.toFixed(1)}%)
                            {alert.status === "EXCEEDED" ? " — Budget exceeded!" : " — Approaching limit!"}
                        </Alert>
                    ))}
                </Box>
            )}
        </Paper>
    );
};

export { DashboardBudgetAlerts };
