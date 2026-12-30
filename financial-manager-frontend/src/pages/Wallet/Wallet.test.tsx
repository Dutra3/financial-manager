import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Wallet } from "./index";
import * as assetApi from "../../api/assetApi";

vi.mock("../../api/assetApi", () => ({
    getAssets: vi.fn(),
    getAsset: vi.fn(),
    createAssetTransaction: vi.fn(),
    updateAssetTransaction: vi.fn(),
    getPortfolio: vi.fn(),
    getPortfolioHistory: vi.fn(),
    getAllocation: vi.fn(),
    refreshPrices: vi.fn(),
    getAssetTransactions: vi.fn(),
    deleteAssetTransaction: vi.fn(),
}));

vi.mock("../../hooks/useUserName", () => ({ useUserName: () => "Gabriel" }));
vi.mock("../../components/SideBar", () => ({ SideBar: () => null }));
vi.mock("../../components/Header", () => ({ Header: ({ title }: { title: string }) => <div>{title}</div> }));
vi.mock("../../components/InvestmentModal", () => ({ InvestmentModal: () => null }));

const mockedApi = vi.mocked(assetApi);

const asset = (overrides: Partial<assetApi.Asset> = {}): assetApi.Asset => ({
    id: "a1", ticker: "PETR4", name: "Petrobras", assetType: "STOCK",
    description: "", type: "Energy", industrySegment: "Oil & Gas",
    price: 40, tagAlong: null, peRatio: null, dividendYield: null,
    pbRatio: null, lastDividend: null, isBesst: null, isNewMarket: null,
    ...overrides,
});

const position = (overrides: Partial<assetApi.Position> = {}): assetApi.Position => ({
    assetId: "a1", ticker: "PETR4", name: "Petrobras", assetType: "STOCK",
    quantity: 10, averagePrice: 30, totalInvested: 300, dividends: 0,
    currentValue: 400, profitLoss: 100, profitLossPercent: 33.33, realizedPnL: 0,
    ...overrides,
});

const renderWallet = () => {
    localStorage.setItem("userId", "user-1");
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    return render(
        <QueryClientProvider client={client}>
            <Wallet />
        </QueryClientProvider>
    );
};

describe("Wallet", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        mockedApi.getAssets.mockResolvedValue([]);
        mockedApi.getPortfolio.mockResolvedValue([]);
        mockedApi.getPortfolioHistory.mockResolvedValue([]);
        mockedApi.getAllocation.mockResolvedValue([]);
        mockedApi.getAssetTransactions.mockResolvedValue([]);
    });

    it("renders positions with P&L when portfolio has data", async () => {
        mockedApi.getPortfolio.mockResolvedValue([position()]);
        renderWallet();

        await waitFor(() => {
            expect(screen.getByText("My Positions")).toBeInTheDocument();
            expect(screen.getByText("PETR4")).toBeInTheDocument();
            expect(screen.getByText(/\(33\.3%\)/)).toBeInTheDocument();
        });
    });

    it("shows wallet total value and last quote freshness in the summary", async () => {
        mockedApi.getPortfolio.mockResolvedValue([position({
            priceUpdatedAt: new Date().toISOString(),
        })]);
        renderWallet();

        await waitFor(() => {
            expect(screen.getByText(/Valor da carteira/i)).toBeInTheDocument();
            expect(screen.getAllByText(/R\$400,00/).length).toBeGreaterThan(0);
            expect(screen.getByText(/Cotações atualizadas/i)).toBeInTheDocument();
        });
    });

    it("shows empty catalog state when no assets match the tab", async () => {
        renderWallet();
        fireEvent.click(screen.getByText("Catálogo"));

        await waitFor(() => {
            expect(screen.getByText(/No stocks found/i)).toBeInTheDocument();
        });
    });

    it("renders asset rows in the catalog tab and activity in the activity tab", async () => {
        mockedApi.getAssets.mockResolvedValue([asset()]);
        mockedApi.getAssetTransactions.mockResolvedValue([{
            id: "t1", assetId: "a1", userId: "user-1", type: "BUY",
            quantity: 10, price: 30, transactionDate: "2025-01-15",
        }]);
        renderWallet();

        fireEvent.click(screen.getByText("Catálogo"));
        await waitFor(() => {
            expect(screen.getByText("Petrobras")).toBeInTheDocument();
        });

        fireEvent.click(screen.getByText("Movimentações"));
        await waitFor(() => {
            expect(screen.getByText("Activity")).toBeInTheDocument();
            expect(screen.getByText("BUY")).toBeInTheDocument();
        });
    });
});
