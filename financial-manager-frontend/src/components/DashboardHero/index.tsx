import { Box, Paper, Typography, Button } from "@mui/material";
import { FiPlusCircle } from "react-icons/fi";
import { CurrencyToggle } from "../CurrencyToggle";
import { Currency, convertCurrency } from "../../utils/currency";
import "./DashboardHero.css";

const LOCALE: Record<string, string> = {
    USD: "en-US",
    BRL: "pt-BR",
    EUR: "de-DE",
    CAD: "en-CA",
    GBP: "en-GB",
};

const formatCurrency = (amount: number, currency: string) => {
    const locale = LOCALE[currency] || "en-US";
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        minimumFractionDigits: 2,
    }).format(amount);
};

interface DashboardHeroProps {
    balance: number;
    netWorth: number | undefined;
    currency: Currency;
    onCurrencyChange: (currency: Currency) => void;
    rates: Record<string, number> | undefined;
    onNewTransaction: () => void;
}

// The cash balance ("saldo disponível") is what you can spend today; net
// worth also counts invested assets. Keeping them visually distinct avoids
// the common confusion of mistaking illiquid portfolio value for cash on
// hand.
const DashboardHero: React.FC<DashboardHeroProps> = ({
    balance,
    netWorth,
    currency,
    onCurrencyChange,
    rates,
    onNewTransaction,
}) => {
    return (
        <Paper className="dashboard-hero" sx={{ backgroundColor: "var(--primary-color)" }}>
            <Box className="dashboard-hero-main">
                <Typography className="dashboard-hero-label">Saldo disponível</Typography>
                <Typography className="dashboard-hero-amount">
                    {formatCurrency(convertCurrency(balance, rates, currency), currency)}
                </Typography>
                {netWorth !== undefined && (
                    <Typography className="dashboard-hero-networth">
                        Patrimônio total: {formatCurrency(convertCurrency(netWorth, rates, currency), currency)}
                    </Typography>
                )}
            </Box>
            <Box className="dashboard-hero-actions">
                <CurrencyToggle currency={currency} onChange={onCurrencyChange} />
                <Button
                    variant="contained"
                    startIcon={<FiPlusCircle />}
                    onClick={onNewTransaction}
                    fullWidth
                >
                    Nova transação
                </Button>
            </Box>
        </Paper>
    );
};

export { DashboardHero };
