import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
    getAssets, createAssetTransaction, updateAssetTransaction, getPortfolio,
    getPortfolioHistory, getAllocation, refreshPrices, getAssetTransactions,
    deleteAssetTransaction, AssetTransaction, Asset,
} from "../../api/assetApi";
import { getUserId } from "../../utils/auth";

export interface InvestmentInput {
    id?: string;
    editingTx?: AssetTransaction | null;
    selectedAsset?: Asset | null;
    quantity: number;
    price: number;
    transactionDate: string;
    type: string;
}

export const useWalletData = () => {
    const queryClient = useQueryClient();
    const userId = getUserId();

    const invalidatePortfolio = () => {
        queryClient.invalidateQueries({ queryKey: ["portfolio", userId] });
        queryClient.invalidateQueries({ queryKey: ["portfolio-history", userId] });
        queryClient.invalidateQueries({ queryKey: ["portfolio-allocation", userId] });
        queryClient.invalidateQueries({ queryKey: ["asset-transactions", userId] });
    };

    const refreshMutation = useMutation({
        mutationFn: refreshPrices,
        onSuccess: () => {
            invalidatePortfolio();
            queryClient.invalidateQueries({ queryKey: ["assets"] });
        },
    });

    const deleteTxMutation = useMutation({
        mutationFn: deleteAssetTransaction,
        onSuccess: invalidatePortfolio,
    });

    const { data: assetTransactions = [] } = useQuery<AssetTransaction[]>({
        queryKey: ["asset-transactions", userId],
        queryFn: () => getAssetTransactions(userId),
    });

    const { data: allocation = [] } = useQuery({
        queryKey: ["portfolio-allocation", userId],
        queryFn: () => getAllocation(userId),
    });

    const { data: history = [] } = useQuery({
        queryKey: ["portfolio-history", userId],
        queryFn: () => getPortfolioHistory(userId),
    });

    const { data: positions = [] } = useQuery({
        queryKey: ["portfolio", userId],
        queryFn: () => getPortfolio(userId),
    });

    const { data: assets = [], isLoading } = useQuery({
        queryKey: ["assets"],
        queryFn: () => getAssets(),
    });

    const saveInvestment = async ({ id, editingTx, selectedAsset, quantity, price, transactionDate, type }: InvestmentInput) => {
        const payload = {
            userId,
            type: type as "BUY" | "SELL" | "DIVIDEND",
            quantity,
            price,
            transactionDate,
        };
        if (id) {
            await updateAssetTransaction(id, { ...payload, assetId: editingTx!.assetId });
        } else {
            if (!selectedAsset) return;
            await createAssetTransaction({ ...payload, assetId: selectedAsset.id });
        }
        invalidatePortfolio();
    };

    return {
        positions, allocation, history, assets, isLoading, assetTransactions,
        refreshMutation, deleteTxMutation, saveInvestment,
    };
};
