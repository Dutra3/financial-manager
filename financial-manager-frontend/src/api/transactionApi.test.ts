import { describe, it, expect, vi, beforeEach } from "vitest";
import apiClient from "./apiClient";
import { getTransactions } from "./transactionApi";

vi.mock("./apiClient", () => ({ default: { get: vi.fn() } }));

const mockedGet = vi.mocked(apiClient.get);

const tx = (id: string) => ({ id, name: id, description: "", amount: 1, paymentDate: "2026-01-01", type: "DEBIT", category: "Food" });

describe("getTransactions", () => {
    beforeEach(() => vi.clearAllMocks());

    it("walks every page instead of stopping at the first one", async () => {
        mockedGet
            .mockResolvedValueOnce({ data: { content: [tx("a"), tx("b")], last: false, totalPages: 2 } })
            .mockResolvedValueOnce({ data: { content: [tx("c")], last: true, totalPages: 2 } });

        const result = await getTransactions("u1");

        expect(result.map((t) => t.id)).toEqual(["a", "b", "c"]);
        expect(mockedGet).toHaveBeenCalledTimes(2);
        expect(mockedGet.mock.calls[1][1]).toMatchObject({ params: { page: 1 } });
    });

    it("makes a single request when everything fits in one page", async () => {
        mockedGet.mockResolvedValueOnce({ data: { content: [tx("a")], last: true, totalPages: 1 } });

        expect(await getTransactions("u1")).toHaveLength(1);
        expect(mockedGet).toHaveBeenCalledTimes(1);
    });
});
