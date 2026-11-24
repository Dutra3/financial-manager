import { describe, it, expect, vi, beforeEach } from "vitest";
import axios from "axios";

vi.mock("axios");

const fns: { request?: any; responseError?: any } = {};

const setup = async () => {
    vi.resetModules();
    const interceptors = {
        request: { use: vi.fn((fn) => { fns.request = fn; }) },
        response: { use: vi.fn((_ok, err) => { fns.responseError = err; }) },
    };
    const inst = {
        interceptors,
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
        fns.request = undefined;
        fns.responseError = undefined;
    });

    it("attaches the bearer token to requests", async () => {
        await setup();
        localStorage.setItem("token", "tok-1");
        const config: any = { headers: {} };
        fns.request(config);
        expect(config.headers.Authorization).toBe("Bearer tok-1");
    });

    it("refreshes once and retries on 401", async () => {
        const inst = await setup();
        localStorage.setItem("token", "old");
        localStorage.setItem("refreshToken", "ref-1");
        vi.mocked(axios.post).mockResolvedValue({
            data: { token: "new-tok", refreshToken: "new-ref", userId: "u1" },
        } as any);
        inst.request.mockResolvedValue({ data: "ok" });

        const error = apiError(401, "/transactions");
        const result = await fns.responseError(error);

        expect(axios.post).toHaveBeenCalledTimes(1);
        expect(axios.post).toHaveBeenCalledWith(
            expect.stringContaining("/auth/refresh"),
            { refreshToken: "ref-1" },
            expect.anything()
        );
        expect(error.config.headers.Authorization).toBe("Bearer new-tok");
        expect(error.config._retried).toBe(true);
        expect(inst.request).toHaveBeenCalledWith(error.config);
        expect(result).toEqual({ data: "ok" });
        expect(localStorage.getItem("token")).toBe("new-tok");
    });

    it("shares a single refresh call across concurrent 401s", async () => {
        const inst = await setup();
        localStorage.setItem("refreshToken", "ref-1");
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
        resolveRefresh({ data: { token: "t", refreshToken: "r", userId: "u" } });
        await Promise.all([p1, p2]);

        expect(inst.request).toHaveBeenCalledTimes(2);
    });

    it("clears the session when refresh fails", async () => {
        await setup();
        localStorage.setItem("token", "old");
        localStorage.setItem("refreshToken", "ref-1");
        localStorage.setItem("userId", "u1");
        vi.mocked(axios.post).mockRejectedValue(new Error("expired"));

        const error = apiError(401, "/transactions");
        await expect(fns.responseError(error)).rejects.toBe(error);

        expect(localStorage.getItem("token")).toBeNull();
        expect(localStorage.getItem("refreshToken")).toBeNull();
        expect(localStorage.getItem("userId")).toBeNull();
    });

    it("does not refresh for auth endpoints", async () => {
        await setup();
        const error = apiError(401, "/auth/login");
        await expect(fns.responseError(error)).rejects.toBe(error);
        expect(axios.post).not.toHaveBeenCalled();
    });

    it("does not retry twice", async () => {
        const inst = await setup();
        localStorage.setItem("refreshToken", "ref-1");
        vi.mocked(axios.post).mockResolvedValue({
            data: { token: "t", refreshToken: "r", userId: "u" },
        } as any);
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
