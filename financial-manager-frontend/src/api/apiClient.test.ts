import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";

vi.mock("axios");

const fns: { responseError?: any } = {};

const setup = async () => {
    vi.resetModules();
    const inst = {
        interceptors: {
            response: { use: vi.fn((_ok, err) => { fns.responseError = err; }) },
        },
        request: vi.fn(),
        get: vi.fn(),
        post: vi.fn(),
    };
    vi.mocked(axios.create).mockReturnValue(inst as any);
    await import("./apiClient");
    return inst;
};

const apiError = (status: number, url: string): any => ({
    response: { status, data: {} },
    config: { url, headers: {} },
});

describe("apiClient", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        localStorage.clear();
        fns.responseError = undefined;
    });

    it("creates the client with credentials and timeout", async () => {
        await setup();
        expect(axios.create).toHaveBeenCalledWith(
            expect.objectContaining({ withCredentials: true, timeout: 15000 })
        );
    });

    it("refreshes the session and retries on 401", async () => {
        const inst = await setup();
        vi.mocked(axios.post).mockResolvedValue({
            data: { userId: "u1", email: "a@b.com" },
        } as any);
        inst.request.mockResolvedValue({ data: "ok" });

        const error = apiError(401, "/transactions");
        const result = await fns.responseError(error);

        expect(axios.post).toHaveBeenCalledTimes(1);
        expect(axios.post).toHaveBeenCalledWith(
            expect.stringContaining("/auth/refresh"),
            undefined,
            expect.objectContaining({ withCredentials: true })
        );
        expect(error.config._retried).toBe(true);
        expect(inst.request).toHaveBeenCalledWith(error.config);
        expect(result).toEqual({ data: "ok" });
        expect(localStorage.getItem("userId")).toBe("u1");
    });

    it("shares a single refresh call across concurrent 401s", async () => {
        const inst = await setup();
        let resolveRefresh: (v: any) => void = () => {};
        vi.mocked(axios.post).mockImplementation(
            () => new Promise((res) => { resolveRefresh = res; })
        );
        inst.request.mockResolvedValue({ data: "ok" });

        const e1 = apiError(401, "/transactions");
        const e2 = apiError(401, "/accounts");
        const p1 = fns.responseError(e1);
        const p2 = fns.responseError(e2);

        expect(axios.post).toHaveBeenCalledTimes(1);
        resolveRefresh({ data: { userId: "u1" } });
        await Promise.all([p1, p2]);

        expect(inst.request).toHaveBeenCalledTimes(2);
    });

    it("clears the session when refresh fails", async () => {
        await setup();
        localStorage.setItem("userId", "u1");
        localStorage.setItem("token", "legacy");
        vi.mocked(axios.post).mockRejectedValue(new Error("expired"));

        const error = apiError(401, "/transactions");
        await expect(fns.responseError(error)).rejects.toBe(error);

        expect(localStorage.getItem("userId")).toBeNull();
        expect(localStorage.getItem("token")).toBeNull();
    });

    it("does not refresh for auth endpoints", async () => {
        await setup();
        const error = apiError(401, "/auth/login");
        await expect(fns.responseError(error)).rejects.toBe(error);
        expect(axios.post).not.toHaveBeenCalled();
    });

    it("does not retry twice", async () => {
        const inst = await setup();
        vi.mocked(axios.post).mockResolvedValue({ data: { userId: "u" } } as any);
        inst.request.mockResolvedValue({ data: "ok" });

        const error = apiError(401, "/transactions");
        error.config._retried = true;
        await expect(fns.responseError(error)).rejects.toBe(error);
        expect(axios.post).not.toHaveBeenCalled();
    });

    it("normalizes network errors", async () => {
        await setup();
        const error: any = { code: "ECONNABORTED", config: { url: "/x", headers: {} } };
        await expect(fns.responseError(error)).rejects.toBe(error);
        expect(error.message).toBe("Request timed out. Please try again.");
    });
});
