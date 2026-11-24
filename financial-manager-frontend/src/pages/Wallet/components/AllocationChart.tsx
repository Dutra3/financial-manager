import { Typography, Paper } from "@mui/material";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Allocation } from "../../../api/assetApi";
import { ALLOCATION_COLORS, formatPrice } from "../walletFormat";

interface AllocationChartProps {
    allocation: Allocation[];
}

export const AllocationChart = ({ allocation }: AllocationChartProps) => {
    if (allocation.length === 0) return null;

    return (
        <>
            <Typography variant="h6" sx={{ color: "var(--text-color)", marginBottom: 1 }}>Allocation</Typography>
            <Paper sx={{ backgroundColor: "var(--primary-color)", padding: 2, marginBottom: 3 }}>
                <ResponsiveContainer width="100%" height={280}>
                    <PieChart>
                        <Pie
                            data={allocation as any}
                            dataKey="currentValue"
                            nameKey="assetType"
                            cx="50%"
                            cy="50%"
                            outerRadius={90}
                            label={(entry: any) => `${entry.assetType} ${entry.percent.toFixed(1)}%`}
                        >
                            {allocation.map((_, i) => (
                                <Cell key={i} fill={ALLOCATION_COLORS[i % ALLOCATION_COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip formatter={(value: any) => formatPrice(Number(value))}
                            contentStyle={{ backgroundColor: "var(--primary-color)", border: "1px solid var(--text-color)", color: "var(--text-color)" }} />
                        <Legend />
                    </PieChart>
                </ResponsiveContainer>
            </Paper>
        </>
    );
};
