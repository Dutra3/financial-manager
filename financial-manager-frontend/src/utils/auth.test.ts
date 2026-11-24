import { describe, it, expect, beforeEach, vi } from "vitest";
import { getUserId, saveSession, logout } from "./auth";

vi.mock("../api/authApi", () => ({ logoutSession: vi.fn().mockResolvedValue(undefined) }));

describe("auth utils", () => {
    beforeEach(() => localStorage.clear());

    it("clears the session and redirects when no user id exists", () => {
        localStorage.setItem("token", "stale");
        expect(getUserId()).toBe("");
        expect(localStorage.getItem("token")).toBeNull();
        expect(localStorage.getItem("userId")).toBeNull();
    });

    it("stores only the user id after saveSession", () => {
        saveSession("user-123", "a@b.com");
        expect(getUserId()).toBe("user-123");
        expect(localStorage.getItem("token")).toBeNull();
        expect(localStorage.getItem("refreshToken")).toBeNull();
        expect(localStorage.getItem("userEmail")).toBe("a@b.com");
    });

    it("logout clears all session keys", () => {
        saveSession("user-123", "a@b.com");
        logout();
        expect(localStorage.getItem("userId")).toBeNull();
        expect(localStorage.getItem("userEmail")).toBeNull();
    });
});
