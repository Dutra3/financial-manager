import { useState } from "react";
import { Box, Typography } from "@mui/material";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "../../components/Card";
import { Header } from "../../components/Header";
import { SideBar } from "../../components/SideBar";
import { DashboardHero } from "../../components/DashboardHero";
import { MonthlyOverview } from "../../components/MonthlyOverview";
import { DashboardKpis } from "../../components/DashboardKpis";
import { RecentTransactions } from "../../components/RecentTransactions";
import { VisualReports } from "../../components/VisualReports";
import { DashboardGoals } from "../../components/DashboardGoals";
import { DashboardBudgetAlerts } from "../../components/DashboardBudgetAlerts";
import { CashFlowProjection, monthlyNet } from "../../components/CashFlowProjection";
import { TransactionModal } from "../../components/TransactionModal";
import { useDashboardData } from "../../hooks/useDashboardData";
import { useMonthlyData } from "../../hooks/useMonthlyData";
import { computeKpis } from "../../hooks/useDashboardKpis";
import { useExchangeRates, convertCurrency, Currency } from "../../utils/currency";
import { getNetWorth, NetWorth } from "../../api/dashboardApi";
import { getUserId } from "../../utils/auth";
import "./Home.css";
import { useUserName } from "../../hooks/useUserName";

const BASE_CURRENCY: Currency = "USD";

const Home = () => {
    const name = useUserName();
    const queryClient = useQueryClient();
    const [transactionModalOpen, setTransactionModalOpen] = useState(false);
    const { balance, income, expenses, loading, error } = useDashboardData();
    const { monthlyData, transactions, loading: monthlyLoading, error: monthlyError } = useMonthlyData();
    const [currency, setCurrency] = useState<Currency>("USD");
    const { data: rates } = useExchangeRates(BASE_CURRENCY);

    const { data: netWorth } = useQuery<NetWorth>({
        queryKey: ["net-worth", getUserId()],
        queryFn: () => getNetWorth(getUserId()),
        retry: false,
    });

    const convert = (amount: number) => convertCurrency(amount, rates, currency);
    const hasCashFlowData = monthlyNet(transactions).length > 0;

    const closeTransactionModal = () => {
        setTransactionModalOpen(false);
        queryClient.invalidateQueries({ queryKey: ["credits", getUserId()] });
        queryClient.invalidateQueries({ queryKey: ["debits", getUserId()] });
        queryClient.invalidateQueries({ queryKey: ["balance", getUserId()] });
        queryClient.invalidateQueries({ queryKey: ["net-worth", getUserId()] });
    };

    return (
        <main className="home-container">
            <SideBar page="dashboard"/>
            <div className="home-content">
                <Header title={`Olá, ${name}. Aqui você encontra o resumo de suas informações financeiras.`}/>
                {loading ? (
                    <p>Loading dashboard...</p>
                ) : (
                    <>
                        {error && <p className="dashboard-error">{error}</p>}

                        <DashboardHero
                            balance={balance}
                            netWorth={netWorth?.total}
                            currency={currency}
                            onCurrencyChange={setCurrency}
                            rates={rates}
                            onNewTransaction={() => setTransactionModalOpen(true)}
                        />

                        <Box sx={{ display: "flex", gap: 2, flexWrap: "wrap", marginBottom: 3 }}>
                            <Card title="Income" amount={convert(income)} currency={currency} />
                            <Card title="Expenses" amount={convert(expenses)} currency={currency} />
                        </Box>

                        <Box sx={{
                            display: "grid",
                            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
                            gap: 2,
                            marginBottom: 3,
                            alignItems: "stretch",
                        }}>
                            {/* Wrapped so Atenção agora keeps a stable slot: it
                                spans both columns when CashFlowProjection has
                                nothing to show, instead of leaving an empty
                                half-width gap beside it. */}
                            {hasCashFlowData && (
                                <Box sx={{ gridColumn: { xs: "1", md: "1" } }}>
                                    <CashFlowProjection balance={balance} transactions={transactions} currency={currency} />
                                </Box>
                            )}
                            <Box sx={{ gridColumn: hasCashFlowData ? { xs: "1", md: "2" } : "1 / -1" }}>
                                <DashboardBudgetAlerts />
                            </Box>
                        </Box>

                        <DashboardKpis
                            kpis={computeKpis(transactions)}
                            rates={rates}
                            currency={currency}
                        />
                        <DashboardGoals />

                        <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 1, marginTop: 3 }}>
                            Relatórios detalhados
                        </Typography>
                        <VisualReports
                            transactions={transactions}
                            monthlyData={monthlyData}
                            rates={rates}
                            currency={currency}
                        />
                        <MonthlyOverview
                            data={monthlyData}
                            loading={monthlyLoading}
                            error={monthlyError}
                            rates={rates}
                            currency={currency}
                        />
                        <RecentTransactions
                            transactions={transactions}
                            loading={monthlyLoading}
                            error={monthlyError}
                            rates={rates}
                            currency={currency}
                        />
                    </>
                )}
            </div>

            <TransactionModal open={transactionModalOpen} onClose={closeTransactionModal} />
        </main>
    );
};

export { Home };
