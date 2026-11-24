import { useState } from "react";
import { Header } from "../../components/Header";
import { SideBar } from "../../components/SideBar";
import { InvestmentModal } from "../../components/InvestmentModal";
import { Asset, AssetTransaction, AssetType } from "../../api/assetApi";
import { useWalletData } from "./useWalletData";
import { TABS } from "./walletFormat";
import { PositionsSection } from "./components/PositionsSection";
import { AllocationChart } from "./components/AllocationChart";
import { HistoryChart } from "./components/HistoryChart";
import { AssetCatalog } from "./components/AssetCatalog";
import { ActivityFeed } from "./components/ActivityFeed";
import "./Wallet.css";
import { useUserName } from "../../hooks/useUserName";

const Wallet = () => {
    const name = useUserName();
    const [activeTab, setActiveTab] = useState<AssetType>("STOCK");
    const [modalOpen, setModalOpen] = useState(false);
    const [selectedAsset, setSelectedAsset] = useState<Asset | null>(null);
    const [editingTx, setEditingTx] = useState<AssetTransaction | null>(null);

    const {
        positions, allocation, history, assets, isLoading, assetTransactions,
        refreshMutation, deleteTxMutation, saveInvestment,
    } = useWalletData();

    const openModal = (asset: Asset) => {
        setSelectedAsset(asset);
        setEditingTx(null);
        setModalOpen(true);
    };

    const openEditModal = (tx: AssetTransaction) => {
        setEditingTx(tx);
        setSelectedAsset(null);
        setModalOpen(true);
    };

    const closeModal = () => {
        setModalOpen(false);
        setEditingTx(null);
        setSelectedAsset(null);
    };

    const handleSubmit = (quantity: number, price: number, transactionDate: string, type: string, id?: string) =>
        saveInvestment({ id, editingTx, selectedAsset, quantity, price, transactionDate, type });

    const assetLabel = TABS.find((t) => t.value === activeTab)?.label ?? activeTab;

    return (
        <main className="wallet-container">
            <SideBar page="wallet"/>
            <div className="wallet-content">
                <Header title={`Olá, ${name}. Você está na aba de Carteira. Aqui você encontra os ativos disponíveis e pode registrar suas compras.`}/>

                <PositionsSection
                    positions={positions}
                    isRefreshing={refreshMutation.isPending}
                    onRefresh={() => refreshMutation.mutate()}
                />
                <AllocationChart allocation={allocation} />
                <HistoryChart history={history} />
                <AssetCatalog
                    assets={assets}
                    activeTab={activeTab}
                    isLoading={isLoading}
                    onTabChange={setActiveTab}
                    onAdd={openModal}
                />
                <ActivityFeed
                    transactions={assetTransactions}
                    assets={assets}
                    onEdit={openEditModal}
                    onDelete={(id) => deleteTxMutation.mutate(id)}
                />
            </div>

            <InvestmentModal
                open={modalOpen}
                onClose={closeModal}
                title={editingTx ? "Edit Transaction" : `Add ${assetLabel.replace(/s$/, "")} Transaction`}
                itemName={editingTx
                    ? (assets.find((a) => a.id === editingTx.assetId)?.name || "")
                    : (selectedAsset ? `${selectedAsset.name}${selectedAsset.ticker ? ` (${selectedAsset.ticker})` : ""}` : "")}
                itemPrice={editingTx ? editingTx.price : (selectedAsset?.price || 0)}
                editing={editingTx}
                onSubmit={handleSubmit}
            />
        </main>
    );
};

export { Wallet };
