import { Box, Typography, Paper, Button, Tooltip } from "@mui/material";
import { formatDistanceToNow } from "date-fns";
import { Position } from "../../../api/assetApi";
import { formatPrice, formatQuoteAge } from "../walletFormat";

interface WalletSummaryProps {
    positions: Position[];
    isRefreshing: boolean;
    onRefresh: () => void;
}

export const WalletSummary = ({ positions, isRefreshing, onRefresh }: WalletSummaryProps) => {
    const totalValue = positions.reduce((sum, p) => sum + p.currentValue, 0);
    const totalInvested = positions.reduce((sum, p) => sum + p.totalInvested, 0);
    const totalProfitLoss = positions.reduce((sum, p) => sum + p.profitLoss, 0);

    const lastQuoteAt = formatQuoteAge(positions.map((p) => p.priceUpdatedAt));

    return (
        <Paper sx={{
            backgroundColor: "var(--primary-color)",
            padding: 3,
            marginBottom: 3,
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "flex-start",
            gap: 2,
        }}>
            <Box>
                <Typography sx={{ color: "var(--text-color)", opacity: 0.6, fontSize: "0.8rem", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                    Valor da carteira (R$)
                </Typography>
                <Typography sx={{ color: "var(--text-color)", fontSize: "2rem", fontWeight: 700 }}>
                    {formatPrice(totalValue)}
                </Typography>
                <Box sx={{ display: "flex", gap: 2, marginTop: 1, flexWrap: "wrap" }}>
                    <Typography sx={{ color: "var(--text-color)", opacity: 0.7, fontSize: "0.85rem" }}>
                        Investido: {formatPrice(totalInvested)}
                    </Typography>
                    <Typography sx={{ color: totalProfitLoss >= 0 ? "#4caf50" : "#f44336", fontSize: "0.85rem", fontWeight: 600 }}>
                        {totalProfitLoss >= 0 ? "+" : ""}{formatPrice(totalProfitLoss)}
                    </Typography>
                </Box>
            </Box>

            <Box sx={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1 }}>
                <Tooltip title={lastQuoteAt ? new Date(lastQuoteAt).toLocaleString("pt-BR") : "Nenhuma cotação registrada ainda"} arrow>
                    <Typography sx={{ color: "var(--text-color)", opacity: 0.6, fontSize: "0.8rem" }}>
                        {lastQuoteAt
                            ? `Cotações atualizadas ${formatDistanceToNow(new Date(lastQuoteAt), { addSuffix: true })}`
                            : "Sem cotações ainda"}
                    </Typography>
                </Tooltip>
                <Button size="small" variant="outlined" disabled={isRefreshing}
                    onClick={onRefresh}
                    sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                    {isRefreshing ? "Refreshing..." : "Refresh Prices"}
                </Button>
            </Box>
        </Paper>
    );
};
