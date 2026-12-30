import { Box, Typography, Paper, Button, Table, TableBody, TableCell, TableContainer, TableHead, TableRow } from "@mui/material";
import { Position } from "../../../api/assetApi";
import { formatPrice } from "../walletFormat";

interface PositionsSectionProps {
    positions: Position[];
    onGoToCatalog?: () => void;
}

export const PositionsSection = ({ positions, onGoToCatalog }: PositionsSectionProps) => {
    if (positions.length === 0) {
        return (
            <Paper sx={{ backgroundColor: "var(--primary-color)", padding: 4, textAlign: "center", marginBottom: 3 }}>
                <Typography sx={{ color: "var(--text-color)", marginBottom: 1 }}>
                    Você ainda não tem nenhuma posição na carteira.
                </Typography>
                {onGoToCatalog && (
                    <Box sx={{ marginTop: 1 }}>
                        <Button variant="outlined" onClick={onGoToCatalog}
                            sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                            Ver catálogo de ativos
                        </Button>
                    </Box>
                )}
            </Paper>
        );
    }

    return (
        <>
            <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 1 }}>My Positions</Typography>
            <TableContainer component={Paper} sx={{ backgroundColor: "var(--primary-color)", marginBottom: 3 }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            {["Ticker", "Qty", "Avg Price", "Invested", "Current", "Dividends", "Realized", "P&L"].map((h) => (
                                <TableCell key={h} sx={{ color: "var(--text-color)", fontWeight: "bold" }}>{h}</TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {positions.map((pos) => (
                            <TableRow key={pos.assetId}>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>{pos.ticker}</TableCell>
                                <TableCell sx={{ color: "var(--text-color)" }}>{pos.quantity}</TableCell>
                                <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(pos.averagePrice)}</TableCell>
                                <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(pos.totalInvested)}</TableCell>
                                <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(pos.currentValue)}</TableCell>
                                <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(pos.dividends)}</TableCell>
                                <TableCell sx={{ color: pos.realizedPnL >= 0 ? "#4caf50" : "#f44336" }}>
                                    {pos.realizedPnL >= 0 ? "+" : ""}{formatPrice(pos.realizedPnL)}
                                </TableCell>
                                <TableCell sx={{ color: pos.profitLoss >= 0 ? "#4caf50" : "#f44336", fontWeight: "bold" }}>
                                    {pos.profitLoss >= 0 ? "+" : ""}{formatPrice(pos.profitLoss)} ({pos.profitLossPercent.toFixed(1)}%)
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </TableContainer>
        </>
    );
};
