import { Typography, Paper } from "@mui/material";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { HistoryPoint } from "../../../api/assetApi";
import { formatPrice } from "../walletFormat";

interface HistoryChartProps {
    history: HistoryPoint[];
}

export const HistoryChart = ({ history }: HistoryChartProps) => {
    if (history.length <= 1) return null;

    return (
        <>
            <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 1 }}>Invested Over Time</Typography>
            <Paper sx={{ backgroundColor: "var(--primary-color)", padding: 2, marginBottom: 3 }}>
                <ResponsiveContainer width="100%" height={280}>
                    <LineChart data={history} margin={{ top: 5, right: 20, left: 30, bottom: 5 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(128,128,128,0.3)" />
                        <XAxis dataKey="month" stroke="var(--text-color)" />
                        <YAxis stroke="var(--text-color)" />
                        <Tooltip
                            formatter={(value: any) => formatPrice(Number(value))}
                            contentStyle={{ backgroundColor: "var(--primary-color)", border: "1px solid var(--text-color)", color: "var(--text-color)" }}
                        />
                        <Line type="monotone" dataKey="invested" stroke="#4caf50" name="Invested" strokeWidth={2} />
                    </LineChart>
                </ResponsiveContainer>
            </Paper>
        </>
    );
};
