import { Box, Typography, Button, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, CircularProgress, Tabs, Tab } from "@mui/material";
import { FiPlusCircle } from "react-icons/fi";
import { Asset, AssetType } from "../../../api/assetApi";
import { TABS, formatMetric, formatPrice } from "../walletFormat";

interface AssetCatalogProps {
    assets: Asset[];
    activeTab: AssetType;
    isLoading: boolean;
    onTabChange: (tab: AssetType) => void;
    onAdd: (asset: Asset) => void;
}

export const AssetCatalog = ({ assets, activeTab, isLoading, onTabChange, onAdd }: AssetCatalogProps) => {
    const filteredAssets = assets.filter((a) => a.assetType === activeTab);
    const isStockTab = activeTab === "STOCK";
    const assetLabel = TABS.find((t) => t.value === activeTab)?.label ?? activeTab;

    return (
        <>
            <Tabs value={activeTab} onChange={(_, v) => onTabChange(v)} sx={{ marginBottom: 2, "& .MuiTab-root": { color: "var(--text-color)" }, "& .MuiTabs-indicator": { backgroundColor: "var(--text-color)" } }}>
                {TABS.map((tab) => (
                    <Tab key={tab.value} label={tab.label} value={tab.value} />
                ))}
            </Tabs>

            {isLoading ? (
                <Box sx={{ display: "flex", justifyContent: "center", padding: 4 }}><CircularProgress /></Box>
            ) : filteredAssets.length === 0 ? (
                <Paper sx={{ padding: 4, textAlign: "center", backgroundColor: "var(--primary-color)" }}>
                    <Typography sx={{ color: "var(--text-color)" }}>No {assetLabel.toLowerCase()} found.</Typography>
                </Paper>
            ) : (
                <TableContainer component={Paper} sx={{ backgroundColor: "var(--primary-color)" }}>
                    <Table>
                        <TableHead>
                            <TableRow sx={{ "& th": { backgroundColor: "var(--hover-color)" } }}>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Name</TableCell>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Ticker</TableCell>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Type</TableCell>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Segment</TableCell>
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Price</TableCell>
                                {isStockTab && (
                                    <>
                                        <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>P/E</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Div Yield</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>P/B</TableCell>
                                        <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }}>Last Dividend</TableCell>
                                    </>
                                )}
                                <TableCell sx={{ color: "var(--text-color)", fontWeight: "bold" }} align="right">Actions</TableCell>
                            </TableRow>
                        </TableHead>
                        <TableBody>
                            {filteredAssets.map((asset) => (
                                <TableRow key={asset.id} sx={{ "&:hover": { backgroundColor: "var(--hover-color)" } }}>
                                    <TableCell sx={{ color: "var(--text-color)" }}>{asset.name}</TableCell>
                                    <TableCell sx={{ color: "var(--text-color)" }}>{asset.ticker || "—"}</TableCell>
                                    <TableCell sx={{ color: "var(--text-color)" }}>{asset.type || "—"}</TableCell>
                                    <TableCell sx={{ color: "var(--text-color)" }}>{asset.industrySegment || "—"}</TableCell>
                                    <TableCell sx={{ color: "var(--text-color)" }}>{formatPrice(asset.price)}</TableCell>
                                    {isStockTab && (
                                        <>
                                            <TableCell sx={{ color: "var(--text-color)" }}>{formatMetric(asset.peRatio)}</TableCell>
                                            <TableCell sx={{ color: "var(--text-color)" }}>{formatMetric(asset.dividendYield)}{asset.dividendYield != null ? "%" : ""}</TableCell>
                                            <TableCell sx={{ color: "var(--text-color)" }}>{formatMetric(asset.pbRatio)}</TableCell>
                                            <TableCell sx={{ color: "var(--text-color)" }}>{asset.lastDividend != null ? formatPrice(asset.lastDividend) : "—"}</TableCell>
                                        </>
                                    )}
                                    <TableCell align="right">
                                        <Button size="small" variant="outlined" startIcon={<FiPlusCircle />}
                                            onClick={() => onAdd(asset)}
                                            sx={{ color: "var(--text-color)", borderColor: "var(--text-color)" }}>
                                            Add
                                        </Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </TableContainer>
            )}
        </>
    );
};
