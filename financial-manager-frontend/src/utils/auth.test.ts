import { describe, it, expect, beforeEach } from "vitest";
import { getUserId, saveSession } from "./auth";

describe("auth utils", () => {
    beforeEach(() => localStorage.clear());

    it("clears the session and redirects when no user id exists", () => {
        localStorage.setItem("token", "stale");
        expect(getUserId()).toBe("");
        expect(localStorage.getItem("token")).toBeNull();
        expect(localStorage.getItem("userId")).toBeNull();
    });

    it("returns the stored user id after saveSession", () => {
        saveSession("token-x", "refresh-y", "user-123", "a@b.com");
        expect(getUserId()).toBe("user-123");
        expect(localStorage.getItem("token")).toBe("token-x");
        expect(localStorage.getItem("refreshToken")).toBe("refresh-y");
    });
});
