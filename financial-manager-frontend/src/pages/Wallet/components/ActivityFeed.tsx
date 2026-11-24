import { Typography, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, IconButton } from "@mui/material";
import { FiTrash2, FiEdit2 } from "react-icons/fi";
import { Asset, AssetTransaction } from "../../../api/assetApi";
import { formatPrice } from "../walletFormat";

interface ActivityFeedProps {
    transactions: AssetTransaction[];
    assets: Asset[];
    onEdit: (tx: AssetTransaction) => void;
    onDelete: (id: string) => void;
}

export const ActivityFeed = ({ transactions, assets, onEdit, onDelete }: ActivityFeedProps) => {
    if (transactions.length === 0) return null;

    return (
        <>
            <Typography variant="h6" sx={{ color: "var(--text-color)", marginTop: 3, marginBottom: 1 }}>Activity</Typography>
            <TableContainer component={Paper} sx={{ backgroundColor: "var(--primary-color)" }}>
                <Table size="small">
                    <TableHead>
                        <TableRow>
                            {["Date", "Type", "Asset", "Qty", "Price", "Total", ""].map((h) => (
                                <TableCell key={h} sx={{ color: "var(--text-color)", fontWeight: "bold" }}>{h}</TableCell>
                            ))}
                        </TableRow>
                    </TableHead>
                    <TableBody>
                        {[...transactions]
                            .sort((a, b) => b.transactionDate.localeCompare(a.transactionDate))
                            .map((tx) => {
                                const asset = assets.find((a) => a.id === tx.assetId);
                                return (
                                    <TableRow key={tx.id}>
                                        <TableCell sx={{ color: "var(--text-color)" }}>{tx.transactionDate}</TableCell>
                                        <TableCell sx={{ color: tx.type === "BUY" ? "#4caf50" : tx.type === "SELL" ? "#f44336" : "#ff9800", fontWeight: "bold" }}>
                                            {tx.type}
                                        </TableCell>
                                        <TableCell sx={{ color: "var(--text-color)" }}>{asset?.ticker || asset?.name || "—"}</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)" }}>{tx.quantity}</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(tx.price)}</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(tx.quantity * tx.price)}</TableCell>
                                        <TableCell align="right">
                                            <IconButton size="small" onClick={() => onEdit(tx)}
                                                sx={{ color: "var(--text-color)" }}>
                                                <FiEdit2 size={16} />
                                            </IconButton>
                                            <IconButton size="small" onClick={() => onDelete(tx.id)}
                                                sx={{ color: "var(--text-color)" }}>
                                                <FiTrash2 size={16} />
                                            </IconButton>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}
                    </TableBody>
                </Table>
            </TableContainer>
        </>
    );
};
